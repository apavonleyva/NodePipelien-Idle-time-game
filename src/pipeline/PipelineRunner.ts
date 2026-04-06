/**
 * PipelineRunner — Executes the node graph in dependency order.
 *
 * Features:
 * - Topological sort for execution order
 * - Parallel execution of independent nodes (same parallelGroup)
 * - Caching support
 * - Dynamic node activation/deactivation
 * - Debug logging per node
 * - Validation after each node
 */

import type { NodeResult, PipelineContextData, PipelineRunOptions } from '@/types/pipeline'
import type { PipelineNode } from './PipelineNode'
import { mergeContextUpdate } from './PipelineContext'
import { PipelineCache } from './PipelineCache'

export class PipelineRunner {
  private nodes: Map<string, PipelineNode> = new Map()
  private cache: PipelineCache
  private debugLog: string[] = []

  constructor() {
    this.cache = new PipelineCache()
  }

  /** Register a node in the pipeline */
  addNode(node: PipelineNode): void {
    this.nodes.set(node.id, node)
  }

  /** Remove a node from the pipeline */
  removeNode(nodeId: string): void {
    this.nodes.delete(nodeId)
  }

  /** Get all registered nodes */
  getNodes(): PipelineNode[] {
    return Array.from(this.nodes.values())
  }

  /** Get a specific node */
  getNode(nodeId: string): PipelineNode | undefined {
    return this.nodes.get(nodeId)
  }

  /** Enable/disable a node */
  setNodeEnabled(nodeId: string, enabled: boolean): void {
    const node = this.nodes.get(nodeId)
    if (node) node.enabled = enabled
  }

  /** Compute topological execution order */
  getExecutionOrder(): string[][] {
    const enabled = new Map<string, PipelineNode>()
    for (const [id, node] of this.nodes) {
      if (node.enabled) enabled.set(id, node)
    }

    const visited = new Set<string>()
    const layers: string[][] = []
    const remaining = new Set(enabled.keys())

    while (remaining.size > 0) {
      const layer: string[] = []
      for (const id of remaining) {
        const node = enabled.get(id)!
        const depsResolved = node.dependencies.every(
          dep => !enabled.has(dep) || visited.has(dep)
        )
        if (depsResolved) {
          layer.push(id)
        }
      }

      if (layer.length === 0) {
        // Circular dependency detected — push remaining as-is
        this.debugLog.push(`WARNING: Circular dependency detected among: ${[...remaining].join(', ')}`)
        layers.push([...remaining])
        break
      }

      layers.push(layer)
      for (const id of layer) {
        visited.add(id)
        remaining.delete(id)
      }
    }

    return layers
  }

  /** Run the entire pipeline */
  async run(
    context: PipelineContextData,
    options: PipelineRunOptions = {}
  ): Promise<{ context: PipelineContextData; results: Record<string, NodeResult>; debugLog: string[] }> {
    this.debugLog = []
    const results: Record<string, NodeResult> = {}
    let ctx = { ...context }
    const executionLayers = this.getExecutionOrder()

    this.debugLog.push(`Pipeline started with ${this.nodes.size} nodes, ${executionLayers.length} layers`)

    for (const layer of executionLayers) {
      // Filter to target nodes if specified
      const nodesToRun = options.targetNodes
        ? layer.filter(id => options.targetNodes!.includes(id))
        : layer

      if (nodesToRun.length === 0) continue

      this.debugLog.push(`Layer: [${nodesToRun.join(', ')}]`)

      // Run nodes in this layer in parallel
      const promises = nodesToRun.map(async (nodeId) => {
        const node = this.nodes.get(nodeId)!
        return this.runNode(node, ctx, options)
      })

      const layerResults = await Promise.all(promises)

      // Merge all results into context
      for (const result of layerResults) {
        results[result.nodeId] = result
        if (result.status === 'completed' || result.status === 'cached') {
          ctx = mergeContextUpdate(ctx, result.outputs as Partial<PipelineContextData>)
        }
      }
    }

    this.debugLog.push(`Pipeline completed. ${Object.keys(results).length} nodes executed.`)

    return { context: ctx, results, debugLog: this.debugLog }
  }

  /** Run a single node */
  private async runNode(
    node: PipelineNode,
    context: PipelineContextData,
    options: PipelineRunOptions
  ): Promise<NodeResult> {
    const startTime = performance.now()

    options.onNodeStart?.(node.id)

    // Check cache
    if (!options.bustCache && node.cacheKey) {
      const inputKeys = node.inputs.map(i => i.name)
      const cached = this.cache.get(node.id, context, inputKeys)
      if (cached) {
        this.debugLog.push(`  ${node.id}: CACHED (${cached.duration}ms)`)
        options.onNodeComplete?.(cached)
        return cached
      }
    }

    // Validate inputs
    const inputErrors = node.checkInputs(context)
    if (inputErrors.length > 0) {
      const duration = performance.now() - startTime
      const result: NodeResult = {
        nodeId: node.id,
        status: 'failed',
        outputs: {},
        duration,
        error: `Missing inputs: ${inputErrors.join('; ')}`,
        debugLog: inputErrors,
        validationErrors: inputErrors,
        timestamp: Date.now(),
      }
      this.debugLog.push(`  ${node.id}: FAILED (missing inputs)`)
      options.onNodeError?.(node.id, new Error(result.error))
      return result
    }

    // Execute
    try {
      this.debugLog.push(`  ${node.id}: running...`)
      const outputs = await node.execute(context)
      const duration = performance.now() - startTime

      // Apply outputs to context temporarily for validation
      const updatedContext = mergeContextUpdate(context, outputs)
      const validationErrors = node.validate(updatedContext)

      const result: NodeResult = {
        nodeId: node.id,
        status: validationErrors.length > 0 ? 'failed' : 'completed',
        outputs: outputs as Record<string, unknown>,
        duration,
        debugLog: [`Generated in ${duration.toFixed(0)}ms`],
        validationErrors,
        timestamp: Date.now(),
      }

      // Cache successful results
      if (result.status === 'completed' && node.cacheKey) {
        const inputKeys = node.inputs.map(i => i.name)
        this.cache.set(node.id, result, context, inputKeys)
      }

      this.debugLog.push(`  ${node.id}: ${result.status} (${duration.toFixed(0)}ms)`)
      options.onNodeComplete?.(result)
      return result
    } catch (err) {
      const duration = performance.now() - startTime
      const error = err instanceof Error ? err : new Error(String(err))
      const result: NodeResult = {
        nodeId: node.id,
        status: 'failed',
        outputs: {},
        duration,
        error: error.message,
        debugLog: [error.stack ?? error.message],
        validationErrors: [],
        timestamp: Date.now(),
      }
      this.debugLog.push(`  ${node.id}: ERROR — ${error.message}`)
      options.onNodeError?.(node.id, error)
      return result
    }
  }

  /** Clear all cached node results */
  clearCache(): void {
    this.cache.clear()
  }

  /** Get debug log from last run */
  getDebugLog(): string[] {
    return this.debugLog
  }

  /** Get the dependency tree as a printable string */
  visualize(): string {
    const lines: string[] = ['Pipeline Graph:', '']
    const roots = Array.from(this.nodes.values()).filter(n => n.dependencies.length === 0)

    const printNode = (node: PipelineNode, prefix: string, isLast: boolean) => {
      const connector = isLast ? '└─' : '├─'
      const status = node.enabled ? '' : ' (disabled)'
      lines.push(`${prefix}${connector} ${node.name}${status}`)

      const children = Array.from(this.nodes.values()).filter(n => n.dependencies.includes(node.id))
      const childPrefix = prefix + (isLast ? '   ' : '│  ')
      children.forEach((child, i) => {
        printNode(child, childPrefix, i === children.length - 1)
      })
    }

    roots.forEach((root, i) => {
      printNode(root, '', i === roots.length - 1)
    })

    return lines.join('\n')
  }
}
