/**
 * Express API 服务器
 *
 * 功能：
 * 1. 提供 RESTful API 接口
 * 2. 处理跨域请求（开发环境）
 * 3. 静态文件服务（生产环境）
 */

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import dbReady, { getAll, saveAll, getSettings, getAllMemories } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件配置
app.use(cors());  // 允许跨域（开发环境）
app.use(express.json({ limit: '50mb' }));  // 解析 JSON，支持大图片 Base64
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// 静态文件服务（生产环境：服务前端构建产物）
const clientDistPath = path.join(__dirname, '../client/dist');
app.use(express.static(clientDistPath));

/**
 * API: 获取初始化数据
 * GET /api/init
 *
 * 返回所有配置和回忆数据，用于前端初始化
 */
app.get('/api/init', (req, res) => {
  try {
    const data = getAll();
    res.json({
      success: true,
      data
    });
  } catch (error) {
    console.error('[API] 获取初始化数据失败:', error);
    res.status(500).json({
      success: false,
      error: '获取数据失败'
    });
  }
});

/**
 * API: 获取设置
 * GET /api/settings
 */
app.get('/api/settings', (req, res) => {
  try {
    const settings = getSettings();
    res.json({
      success: true,
      data: settings
    });
  } catch (error) {
    console.error('[API] 获取设置失败:', error);
    res.status(500).json({
      success: false,
      error: '获取设置失败'
    });
  }
});

/**
 * API: 获取所有回忆
 * GET /api/memories
 */
app.get('/api/memories', (req, res) => {
  try {
    const memories = getAllMemories();
    res.json({
      success: true,
      data: memories
    });
  } catch (error) {
    console.error('[API] 获取回忆失败:', error);
    res.status(500).json({
      success: false,
      error: '获取回忆失败'
    });
  }
});

/**
 * API: 全量保存数据
 * POST /api/save
 *
 * 接收前端编辑器的 JSON，全量更新数据库
 * 请求体格式：
 * {
 *   settings: { title, bg_music, total_steps, final_message },
 *   memories: [{ image_data, description, layout_type }, ...]
 * }
 */
app.post('/api/save', (req, res) => {
  try {
    const { settings, memories } = req.body;

    // 数据验证
    if (!settings && !memories) {
      return res.status(400).json({
        success: false,
        error: '请提供要保存的数据'
      });
    }

    // 执行保存（事务处理）
    saveAll({ settings, memories });

    res.json({
      success: true,
      message: '保存成功'
    });
  } catch (error) {
    console.error('[API] 保存数据失败:', error);
    res.status(500).json({
      success: false,
      error: '保存数据失败'
    });
  }
});

/**
 * API: 健康检查
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '服务运行正常',
    timestamp: new Date().toISOString()
  });
});

// 生产环境：所有非 API 路由返回前端入口
app.get('*', (req, res) => {
  // 如果是 API 请求但未匹配，返回 404
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({
      success: false,
      error: 'API 端点不存在'
    });
  }

  // 否则返回前端入口（SPA 路由支持）
  const indexPath = path.join(clientDistPath, 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      // 开发环境可能没有构建产物，返回提示
      res.status(200).send(`
        <html>
          <head><title>玫瑰星云</title></head>
          <body style="background:#000;color:#fff;font-family:sans-serif;display:flex;justify-content:center;align-items:center;height:100vh;margin:0;">
            <div style="text-align:center;">
              <h1>🌹 玫瑰星云服务已启动</h1>
              <p>后端 API 运行在 http://localhost:${PORT}</p>
              <p>请启动前端开发服务器访问完整应用</p>
              <p style="color:#888;margin-top:20px;">API 端点：</p>
              <ul style="list-style:none;padding:0;color:#aaa;">
                <li>GET /api/init - 获取初始化数据</li>
                <li>GET /api/settings - 获取设置</li>
                <li>GET /api/memories - 获取回忆列表</li>
                <li>POST /api/save - 保存数据</li>
              </ul>
            </div>
          </body>
        </html>
      `);
    }
  });
});

// 等待数据库初始化完成后启动服务器
dbReady.then(() => {
  app.listen(PORT, () => {
    console.log('');
    console.log('╔════════════════════════════════════════════╗');
    console.log('║     🌹 玫瑰星云 - 3D互动回忆录系统        ║');
    console.log('╠════════════════════════════════════════════╣');
    console.log(`║  服务地址: http://localhost:${PORT}            ║`);
    console.log('║  API 端点: /api/init, /api/save            ║');
    console.log('╚════════════════════════════════════════════╝');
    console.log('');
  });
}).catch((error) => {
  console.error('[Server] 数据库初始化失败:', error);
  process.exit(1);
});

export default app;
