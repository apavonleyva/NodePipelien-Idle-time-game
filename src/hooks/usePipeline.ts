/**
 * usePipeline — React hook for running the pipeline and accessing results.
 */

import { useCallback, useRef } from 'react'
import { useStore } from '@/store'
import { createDefaultPipeline, createEmptyContext } from '@/pipeline'
import type { PipelineRunner } from '@/pipeline'
import { saveAdventureToServer } from '@/utils/adventureData'

export function usePipeline() {
  const runnerRef = useRef<PipelineRunner | null>(null)
  const {
    prompt, context, pipelineStatus, nodeResults, debugLog,
    setPrompt, setPipelineStatus, setContext, setNodeResults,
    setDebugLog, updateNodeResult,
  } = useStore()

  const getRunner = useCallback(() => {
    if (!runnerRef.current) {
      runnerRef.current = createDefaultPipeline()
    }
    return runnerRef.current
  }, [])

  const runPipeline = useCallback(async (inputPrompt?: string) => {
    const runner = getRunner()
    const p = inputPrompt ?? prompt
    setPipelineStatus('running')
    setNodeResults({})
    setDebugLog([])

    const ctx = createEmptyContext(p)

    try {
      const result = await runner.run(ctx, {
        onNodeStart: (nodeId) => {
          updateNodeResult(nodeId, {
            nodeId,
            status: 'running',
            outputs: {},
            duration: 0,
            debugLog: [],
            validationErrors: [],
            timestamp: Date.now(),
          })
        },
        onNodeComplete: (nodeResult) => {
          updateNodeResult(nodeResult.nodeId, nodeResult)
        },
        onNodeError: (nodeId, error) => {
          updateNodeResult(nodeId, {
            nodeId,
            status: 'failed',
            outputs: {},
            duration: 0,
            error: error.message,
            debugLog: [error.message],
            validationErrors: [],
            timestamp: Date.now(),
          })
        },
      })

      setContext(result.context)
      setNodeResults(result.results)
      setDebugLog(result.debugLog)
      setPipelineStatus('completed')

      // Auto-save to adventureData folder
      saveAdventureToServer(result.context).catch((err) => {
        console.warn('Auto-save to adventureData failed:', err)
      })

      return result
    } catch (err) {
      setPipelineStatus('failed')
      setDebugLog([`Pipeline failed: ${err instanceof Error ? err.message : String(err)}`])
      return null
    }
  }, [prompt, getRunner, setPipelineStatus, setContext, setNodeResults, setDebugLog, updateNodeResult])

  const getVisualization = useCallback(() => {
    return getRunner().visualize()
  }, [getRunner])

  const getNodes = useCallback(() => {
    return getRunner().getNodes()
  }, [getRunner])

  const toggleNode = useCallback((nodeId: string, enabled: boolean) => {
    getRunner().setNodeEnabled(nodeId, enabled)
  }, [getRunner])

  const clearCacheAndRun = useCallback(async (inputPrompt?: string) => {
    getRunner().clearCache()
    return runPipeline(inputPrompt)
  }, [getRunner, runPipeline])

  const clearCache = useCallback(() => {
    getRunner().clearCache()
  }, [getRunner])

  return {
    prompt,
    context,
    pipelineStatus,
    nodeResults,
    debugLog,
    setPrompt,
    runPipeline,
    clearCacheAndRun,
    clearCache,
    getVisualization,
    getNodes,
    toggleNode,
  }
}
