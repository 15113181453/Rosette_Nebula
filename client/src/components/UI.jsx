/**
 * UI 叠加层组件
 *
 * 显示：
 * 1. 标题和开始按钮（阶段1）
 * 2. 回忆内容（阶段3）
 * 3. 最终寄语（阶段4后）
 * 4. 音频控制
 */

import { useCallback } from 'react'
import { useMemoryStore, PHASES } from '../stores/memoryStore'
import './UI.css'

function UI() {
  const {
    settings,
    memories,
    phase,
    currentMemoryIndex,
    hasArrivedAtMemory,
    isAudioPlaying,
    isLoading,
    startJourney,
    nextMemory,
    toggleAudio,
    resetScene
  } = useMemoryStore()

  // 当前回忆
  const currentMemory = memories[currentMemoryIndex]

  // 处理开始按钮点击
  const handleStart = useCallback(() => {
    startJourney()
  }, [startJourney])

  // 处理继续按钮点击
  const handleContinue = useCallback(() => {
    nextMemory()
  }, [nextMemory])

  // 处理重新开始
  const handleRestart = useCallback(() => {
    resetScene()
  }, [resetScene])

  if (isLoading) {
    return (
      <div className="ui-overlay loading">
        <div className="spinner"></div>
        <p>正在加载星云...</p>
      </div>
    )
  }

  return (
    <div className="ui-overlay">
      {/* 阶段1: 星海凝视 - 显示标题和开始按钮 */}
      {phase === PHASES.VOID && (
        <div className="void-ui fade-in">
          <h1 className="title">{settings.title}</h1>
          <button className="start-btn" onClick={handleStart}>
            <span className="btn-text">开启回忆</span>
            <span className="btn-glow"></span>
          </button>
        </div>
      )}

      {/* 阶段3: 回忆之旅 - 显示当前回忆内容（仅在到达后显示） */}
      {phase === PHASES.JOURNEY && currentMemory && hasArrivedAtMemory && (
        <div className="memory-ui slide-up">
          <div className={`memory-content layout-${currentMemory.layout_type}`}>
            {currentMemory.image_data && (
              <div className="memory-image">
                <img src={currentMemory.image_data} alt="" />
              </div>
            )}
            {currentMemory.description && (
              <p className="memory-description">{currentMemory.description}</p>
            )}
          </div>
          <button className="continue-btn" onClick={handleContinue}>
            {currentMemoryIndex < memories.length - 1 ? '继续' : '完成旅程'}
          </button>
          <div className="progress-indicator">
            {currentMemoryIndex + 1} / {memories.length}
          </div>
        </div>
      )}

      {/* 阶段4后: 最终寄语 */}
      {phase === PHASES.FINALE && (
        <div className="finale-ui fade-in">
          <p className="final-message">{settings.final_message}</p>
          <button className="restart-btn" onClick={handleRestart}>
            重新开始
          </button>
        </div>
      )}

      {/* 音频控制按钮 */}
      {phase !== PHASES.VOID && settings.bg_music && (
        <button className="audio-btn" onClick={toggleAudio}>
          {isAudioPlaying ? '🔊' : '🔇'}
        </button>
      )}

      {/* 管理入口 */}
      <a href="/admin" className="admin-link">⚙️</a>
    </div>
  )
}

export default UI
