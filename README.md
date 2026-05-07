# 小猫邮差

## 项目概述

这是一个基于浏览器的“治愈系写信社交游戏”前端框架，主题为“猫咪邮差”。用户可以注册/登录、领养小猫、与小猫互动、写信、查看收件箱和发件记录，以及进入奖励商店。

## 目录结构

- `index.html`：主页面，包含所有游戏界面（登录/注册、领养、主游戏、写信、收件箱、发件记录、回信、商店）
- `script.js`：前端逻辑，包括屏幕切换、用户操作、猫咪交互、信件发送与展示等
- `style.css`：样式表（与 `index.html` 内部样式是重复的，但当前项目仍保留了此文件）
- `data-viewer.html`：可能为辅助页面或测试页面
- 图片资源：用于界面和角色展示

## 当前实现情况

### 已完成前端逻辑

- 入口页面与点击进入流程
- 登录/注册界面与客户端表单校验
- 领养猫咪界面
- 主游戏界面：显示用户欢迎语、猫咪心情、交互按钮
- 写信界面：文本输入、发送逻辑触发
- 收件箱界面：用于展示收到的信件列表
- 发件记录界面：用于展示已发送的信件
- 回信界面和商店界面
- 本地会话检测：使用 `localStorage` 保存当前用户 ID
- 猫咪心情自动下降逻辑
- 点击猫咪提升心情并播放交互动画

### 目前缺失 / 待对接

- `api.js` 文件在当前项目目录中缺失，前端引用该文件后才能正常工作
- 前端逻辑依赖以下 API 接口对象：
  - `userAPI`：用户注册、登录、获取用户
  - `catAPI`：创建猫咪、获取猫咪、更新猫咪状态
  - `letterAPI`：发送信件、查询用户信件
- 因为后端/数据库尚未实现，当前项目无法完成持久化存储与真实数据交互

## 后端与数据库工作范围

### 目标功能

- 用户认证与会话管理
- 用户数据保存（用户名、密码、注册时间等）
- 猫咪数据保存（猫咪名称、性别、出生日期、心情值、最后互动时间、所属用户等）
- 信件系统
  - 发送信件到“邮箱/邮筒”
  - 查询用户发件、收件
  - 回复信件功能
- 商店/背包逻辑
  - 奖励道具购买与库存管理
  - 道具使用对猫咪心情的影响

### 建议数据库表设计

- `users`
  - `id`
  - `username`
  - `password_hash`
  - `created_at`

- `cats`
  - `id`
  - `user_id`
  - `name`
  - `gender`
  - `birth_date`
  - `mood`
  - `last_interaction`
  - `created_at`

- `letters`
  - `id`
  - `from_user_id`
  - `to_user_id`
  - `from_cat_name`
  - `content`
  - `reply_to_id`
  - `timestamp`

- `inventory`
  - `id`
  - `user_id`
  - `item_type`
  - `quantity`

### 后端接口建议

- `POST /api/register`
- `POST /api/login`
- `GET /api/users/:id`
- `POST /api/cats`
- `GET /api/cats/:userId`
- `PUT /api/cats/:id`
- `POST /api/letters`
- `GET /api/letters?userId=...`
- `POST /api/inventory`
- `GET /api/inventory?userId=...`

## 运行方式

当前项目是静态前端，若后端 API 未实现，可以直接打开 `index.html` 进行页面预览，但会因为缺少 `api.js` 和后端接口而出现功能异常。

## 备注

目前你负责后端和数据库部分，前端页面已经完成大部分交互设计。下一步建议先补齐 `api.js` / 后端接口，并搭建数据库模型，用于支持用户、猫咪、信件和道具的数据持久化。