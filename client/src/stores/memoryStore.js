/**
 * 全局状态管理 - Zustand Store
 *
 * 管理：
 * 1. 设置数据 (settings)
 * 2. 回忆数据 (memories)
 * 3. 场景状态 (phase, currentMemoryIndex)
 * 4. 相机状态 (isWarping, isFloating)
 * 5. 音频状态 (isPlaying)
 */

import { create } from 'zustand'

// 场景阶段枚举
export const PHASES = {
  VOID: 'void',           // 阶段1: 星海凝视
  NEBULA: 'nebula',       // 阶段2: 玫瑰星云构造
  JOURNEY: 'journey',     // 阶段3: 沉浸式回忆之旅
  SUPERNOVA: 'supernova', // 阶段4: 超新星爆发
  FINALE: 'finale'        // 落幕
}

// API 基础路径
const API_BASE = '/api'

export const useMemoryStore = create((set, get) => ({
  // ========== 数据状态 ==========
  settings: {
    title: '我们的回忆',
    bg_music: '',
    total_steps: 5,
    final_message: '感谢你陪我走过这段旅程',
    nebula_rotation_x: 0,
    nebula_rotation_y: 0,
    nebula_rotation_z: 0,
    explosion_distance: 50
  },
  memories: [],
  isLoading: true,
  error: null,

  // ========== 场景状态 ==========
  phase: PHASES.VOID,
  currentMemoryIndex: -1,  // -1 表示未开始
  isJourneyActive: false,

  // ========== 相机状态 ==========
  isWarping: false,
  hasArrivedAtMemory: false,  // 是否已到达当前回忆点（到达后才显示内容）
  cameraProgress: 0,  // 0-1，相机在路径上的进度

  // ========== 音频状态 ==========
  isAudioPlaying: false,
  audioElement: null,

  // ========== 爆炸状态 ==========
  isCharging: false,      // 蓄力阶段
  chargingProgress: 0,    // 蓄力进度 0-1
  isExploding: false,
  explosionProgress: 0,

  // ========== 数据操作 ==========

  /**
   * 从服务器获取初始化数据
   */
  fetchData: async () => {
    set({ isLoading: true, error: null })
    try {
      const response = await fetch(`${API_BASE}/init`)
      const result = await response.json()

      if (result.success) {
        set({
          settings: result.data.settings || get().settings,
          memories: result.data.memories || [],
          isLoading: false
        })
      } else {
        throw new Error(result.error || '获取数据失败')
      }
    } catch (error) {
      console.error('[Store] 获取数据失败:', error)
      set({ error: error.message, isLoading: false })
    }
  },

  /**
   * 保存数据到服务器
   */
  saveData: async () => {
    const { settings, memories } = get()
    try {
      const response = await fetch(`${API_BASE}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings, memories })
      })
      const result = await response.json()

      if (!result.success) {
        throw new Error(result.error || '保存失败')
      }
      return true
    } catch (error) {
      console.error('[Store] 保存数据失败:', error)
      set({ error: error.message })
      return false
    }
  },

  /**
   * 更新设置
   */
  updateSettings: (newSettings) => {
    set(state => ({
      settings: { ...state.settings, ...newSettings }
    }))
  },

  /**
   * 设置回忆列表
   */
  setMemories: (memories) => {
    set({ memories })
  },

  /**
   * 添加回忆
   */
  addMemory: (memory) => {
    set(state => ({
      memories: [...state.memories, {
        image_data: '',
        description: '',
        layout_type: 'center',
        ...memory
      }]
    }))
  },

  /**
   * 更新单条回忆
   */
  updateMemory: (index, updates) => {
    set(state => {
      const memories = [...state.memories]
      memories[index] = { ...memories[index], ...updates }
      return { memories }
    })
  },

  /**
   * 删除回忆
   */
  deleteMemory: (index) => {
    set(state => ({
      memories: state.memories.filter((_, i) => i !== index)
    }))
  },

  /**
   * 重新排序回忆
   */
  reorderMemories: (fromIndex, toIndex) => {
    set(state => {
      const memories = [...state.memories]
      const [removed] = memories.splice(fromIndex, 1)
      memories.splice(toIndex, 0, removed)
      return { memories }
    })
  },

  // ========== 场景控制 ==========

  /**
   * 设置当前阶段
   */
  setPhase: (phase) => {
    set({ phase })
  },

  /**
   * 开始回忆之旅
   */
  startJourney: () => {
    const { memories, playAudio } = get()
    if (memories.length === 0) {
      console.warn('[Store] 没有回忆数据，无法开始旅程')
      return
    }

    // 播放背景音乐
    playAudio()

    set({
      phase: PHASES.NEBULA,
      isJourneyActive: true,
      currentMemoryIndex: 0,
      hasArrivedAtMemory: false  // 开始时未到达
    })
  },

  /**
   * 前进到下一个回忆
   */
  nextMemory: () => {
    const { currentMemoryIndex, memories } = get()
    const nextIndex = currentMemoryIndex + 1

    if (nextIndex >= memories.length) {
      // 所有回忆已展示，开始蓄力阶段
      set({
        phase: PHASES.SUPERNOVA,
        isCharging: true,
        chargingProgress: 0,
        hasArrivedAtMemory: false
      })
    } else {
      set({
        currentMemoryIndex: nextIndex,
        isWarping: true,
        hasArrivedAtMemory: false  // 开始跃迁时重置
      })
    }
  },

  /**
   * 完成 Warp 跃迁
   */
  completeWarp: () => {
    set({
      isWarping: false,
      hasArrivedAtMemory: true  // 到达后设置为 true
    })
  },

  /**
   * 设置已到达回忆点
   */
  setArrivedAtMemory: (arrived) => {
    set({ hasArrivedAtMemory: arrived })
  },

  /**
   * 设置相机进度
   */
  setCameraProgress: (progress) => {
    set({ cameraProgress: progress })
  },

  // ========== 爆炸控制 ==========

  /**
   * 设置蓄力进度
   */
  setChargingProgress: (progress) => {
    set({ chargingProgress: progress })
  },

  /**
   * 完成蓄力，开始爆炸
   */
  completeCharging: () => {
    set({
      isCharging: false,
      isExploding: true,
      explosionProgress: 0
    })
  },

  /**
   * 设置爆炸进度
   */
  setExplosionProgress: (progress) => {
    set({ explosionProgress: progress })
  },

  /**
   * 完成爆炸，进入落幕
   */
  completeExplosion: () => {
    set({
      isExploding: false,
      phase: PHASES.FINALE
    })
  },

  // ========== 音频控制 ==========

  /**
   * 播放背景音乐
   */
  playAudio: () => {
    const { settings, audioElement } = get()

    if (!settings.bg_music) return

    let audio = audioElement
    if (!audio) {
      audio = new Audio()
      audio.loop = true
      set({ audioElement: audio })
    }

    // 设置音源（支持 Base64 和 URL）
    if (settings.bg_music.startsWith('data:')) {
      audio.src = settings.bg_music
    } else {
      audio.src = settings.bg_music
    }

    audio.play().then(() => {
      set({ isAudioPlaying: true })
    }).catch(error => {
      console.warn('[Store] 音频播放失败:', error)
    })
  },

  /**
   * 暂停音乐
   */
  pauseAudio: () => {
    const { audioElement } = get()
    if (audioElement) {
      audioElement.pause()
      set({ isAudioPlaying: false })
    }
  },

  /**
   * 切换音乐播放状态
   */
  toggleAudio: () => {
    const { isAudioPlaying, playAudio, pauseAudio } = get()
    if (isAudioPlaying) {
      pauseAudio()
    } else {
      playAudio()
    }
  },

  // ========== 重置 ==========

  /**
   * 重置场景状态
   */
  resetScene: () => {
    const { pauseAudio } = get()
    pauseAudio()

    set({
      phase: PHASES.VOID,
      currentMemoryIndex: -1,
      isJourneyActive: false,
      isWarping: false,
      hasArrivedAtMemory: false,
      cameraProgress: 0,
      isCharging: false,
      chargingProgress: 0,
      isExploding: false,
      explosionProgress: 0
    })
  }
}))

export default useMemoryStore
