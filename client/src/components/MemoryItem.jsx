/**
 * 回忆项组件
 *
 * 支持：
 * 1. 拖拽排序
 * 2. 图片上传（自动压缩）
 * 3. 文字编辑
 * 4. 布局选择
 */

import { useState, useCallback } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { useMemoryStore } from '../stores/memoryStore'
import './MemoryItem.css'

// 图片压缩配置
const MAX_WIDTH = 1920
const MAX_HEIGHT = 1080
const QUALITY = 0.8

/**
 * 压缩图片并转为 Base64
 */
function compressImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        let { width, height } = img

        // 计算缩放比例
        if (width > MAX_WIDTH || height > MAX_HEIGHT) {
          const ratio = Math.min(MAX_WIDTH / width, MAX_HEIGHT / height)
          width *= ratio
          height *= ratio
        }

        canvas.width = width
        canvas.height = height

        const ctx = canvas.getContext('2d')
        ctx.drawImage(img, 0, 0, width, height)

        // 转为 Base64
        const base64 = canvas.toDataURL('image/jpeg', QUALITY)
        resolve(base64)
      }
      img.onerror = reject
      img.src = e.target.result
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function MemoryItem({ id, index, memory, onDelete }) {
  const updateMemory = useMemoryStore(state => state.updateMemory)
  const [isUploading, setIsUploading] = useState(false)

  // 拖拽排序配置
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id })

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1
  }

  // 处理图片上传
  const handleImageUpload = useCallback(async (e) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    try {
      const base64 = await compressImage(file)
      updateMemory(index, { image_data: base64 })
    } catch (error) {
      console.error('图片压缩失败:', error)
      alert('图片处理失败，请重试')
    }
    setIsUploading(false)
  }, [index, updateMemory])

  // 处理文字更新
  const handleDescriptionChange = useCallback((e) => {
    updateMemory(index, { description: e.target.value })
  }, [index, updateMemory])

  // 处理布局更新
  const handleLayoutChange = useCallback((e) => {
    updateMemory(index, { layout_type: e.target.value })
  }, [index, updateMemory])

  // 移除图片
  const handleRemoveImage = useCallback(() => {
    updateMemory(index, { image_data: '' })
  }, [index, updateMemory])

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`memory-item ${isDragging ? 'dragging' : ''}`}
    >
      {/* 拖拽手柄 */}
      <div className="drag-handle" {...attributes} {...listeners}>
        <span className="handle-icon">⋮⋮</span>
        <span className="item-index">{index + 1}</span>
      </div>

      {/* 图片区域 */}
      <div className="image-section">
        {memory.image_data ? (
          <div className="image-preview">
            <img src={memory.image_data} alt={`回忆 ${index + 1}`} />
            <button className="remove-image-btn" onClick={handleRemoveImage}>
              ✕
            </button>
          </div>
        ) : (
          <label className="image-upload">
            <input
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              disabled={isUploading}
            />
            {isUploading ? (
              <span className="uploading">处理中...</span>
            ) : (
              <span className="upload-hint">
                <span className="upload-icon">📷</span>
                点击上传图片
              </span>
            )}
          </label>
        )}
      </div>

      {/* 内容区域 */}
      <div className="content-section">
        <textarea
          value={memory.description}
          onChange={handleDescriptionChange}
          placeholder="输入这段回忆的描述..."
          rows={3}
        />

        <div className="layout-select">
          <label>布局：</label>
          <select value={memory.layout_type} onChange={handleLayoutChange}>
            <option value="center">居中</option>
            <option value="left">左对齐</option>
            <option value="right">右对齐</option>
          </select>
        </div>
      </div>

      {/* 删除按钮 */}
      <button className="delete-btn" onClick={onDelete}>
        🗑️
      </button>
    </div>
  )
}

export default MemoryItem
