/**
 * PipelineNode — Base class for all generation nodes.
 *
 * Each node declares inputs, outputs, and dependencies.
 * The run() method reads from context, generates data, and writes back.
 */

import type { NodeDefinition, NodePort, NodeResult, PipelineContextData } from '@/types/pipeline'

export abstract class PipelineNode {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly inputs: NodePort[]
  readonly outputs: NodePort[]
  readonly dependencies: string[]
  enabled: boolean
  parallelGroup?: string
  cacheKey?: string

  constructor(def: NodeDefinition) {
    this.id = def.id
    this.name = def.name
    this.description = def.description
    this.inputs = def.inputs
    this.outputs = def.outputs
    this.dependencies = def.dependencies
    this.enabled = def.enabled
    this.parallelGroup = def.parallelGroup
    this.cacheKey = def.cacheKey
  }

  /** Execute this node's generation logic */
  abstract execute(context: PipelineContextData): Promise<Partial<PipelineContextData>>

  /** Validate this node's outputs after execution */
  validate(context: PipelineContextData): string[] {
    const errors: string[] = []
    for (const output of this.outputs) {
      const key = output.name as keyof PipelineContextData
      const value = context[key]
      if (output.required !== false && (value === null || value === undefined || (Array.isArray(value) && value.length === 0))) {
        errors.push(`${this.id}: missing required output "${output.name}"`)
      }
    }
    return errors
  }

  /** Check if all input dependencies are satisfied */
  checkInputs(context: PipelineContextData): string[] {
    const missing: string[] = []
    for (const input of this.inputs) {
      if (input.required === false) continue
      const key = input.name as keyof PipelineContextData
      const value = context[key]
      if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
        missing.push(`${this.id}: missing required input "${input.name}"`)
      }
    }
    return missing
  }

  /** Get the node definition (for serialization) */
  toDefinition(): NodeDefinition {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      inputs: this.inputs,
      outputs: this.outputs,
      dependencies: this.dependencies,
      enabled: this.enabled,
      parallelGroup: this.parallelGroup,
      cacheKey: this.cacheKey,
    }
  }

  /** Create a NodeResult */
  protected makeResult(
    outputs: Record<string, unknown>,
    duration: number,
    debugLog: string[] = [],
    validationErrors: string[] = []
  ): NodeResult {
    return {
      nodeId: this.id,
      status: validationErrors.length > 0 ? 'failed' : 'completed',
      outputs,
      duration,
      debugLog,
      validationErrors,
      timestamp: Date.now(),
    }
  }
}
