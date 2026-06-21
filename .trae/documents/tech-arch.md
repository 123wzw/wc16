## 1. 架构设计

本应用采用Electron的经典双进程架构：主进程负责系统级操作（文件系统、图像处理），渲染进程负责UI展示，通过IPC通道进行通信。

```mermaid
graph TD
    subgraph "Main Process 主进程"
        A["electron/main.ts"]
        B["文件系统模块\nfs/promises"]
        C["EXIF读取模块\nexifreader"]
        D["PHash算法模块\nsharp + 自定义实现"]
        E["IPC通信层\nipcMain.handle"]
    end
    
    subgraph "Renderer Process 渲染进程"
        F["React App (Vite)"]
        G["状态管理\nzustand"]
        H["UI组件\nreact + tailwindcss"]
        I["IPC通信层\nipcRenderer.invoke"]
    end
    
    subgraph "Preload Script"
        J["electron/preload.ts"]
        K["安全的API暴露\ncontextBridge"]
    end
    
    A --> B
    A --> C
    A --> D
    A --> E
    F --> G
    F --> H
    F --> I
    J --> K
    E <--> K
    I <--> K
```

## 2. 技术描述

- **框架**：Electron@33 + React@18 + TypeScript@5
- **构建工具**：Vite@5 + electron-vite 脚手架
- **前端**：React@18 + tailwindcss@3 + zustand@4 + lucide-react@0.400
- **图像处理**：sharp@0.33（图像缩放、像素读取）
- **EXIF读取**：exifreader@4
- **包管理器**：npm
- **初始化工具**：electron-vite

## 3. 核心依赖说明

| 依赖包 | 用途 |
|--------|------|
| electron | 桌面应用框架 |
| react / react-dom | UI框架 |
| typescript | 类型安全 |
| tailwindcss | CSS框架 |
| zustand | 状态管理 |
| lucide-react | 图标库 |
| sharp | 高性能图像处理 |
| exifreader | EXIF元数据读取 |
| electron-vite | Electron + Vite 集成构建工具 |

## 4. IPC 通道定义

| 通道名 | 方向 | 参数 | 返回值 | 用途 |
|--------|------|------|--------|------|
| `folder:select` | Renderer → Main | 无 | `{ path: string } | 打开文件夹选择对话框 |
| `photos:scan` | Renderer → Main | `folderPath: string` | `Photo[]` | 扫描文件夹获取照片列表 |
| `photos:readExif` | Main → Renderer | `filePath: string` | `ExifData` | 读取单张照片EXIF |
| `photos:calculateHash` | Main → Renderer | `filePath: string` | `{ hash: string }` | 计算PHash值 |
| `photos:organize` | Renderer → Main | `photos: Photo[], move: boolean` | `OrganizeResult` | 按年份移动照片 |
| `photos:delete` | Renderer → Main | `filePath: string` | `boolean` | 删除照片 |
| `progress:update` | Main → Renderer | `ProgressEvent` | - | 推送处理进度 |

## 5. 数据模型定义

```mermaid
erDiagram
    PHOTO {
        string id
        string filePath
        string fileName
        number fileSize
        string hash "PHash感知哈希值"
        number year "拍摄年份，从EXIF提取"
        Date dateTime "拍摄时间"
        string cameraModel "相机型号"
        number iso "ISO感光度"
        number aperture "光圈值"
        number shutterSpeed "快门速度"
        number focalLength "焦距"
        string thumbnail "缩略图base64"
    }
    
    DUPLICATE_PAIR {
        string id
        string photo1Id
        string photo2Id
        number hammingDistance "汉明距离"
        number similarity "相似度百分比"
    }
    
    PHOTO ||--o{ DUPLICATE_PAIR : "配对1"
    PHOTO ||--o{ DUPLICATE_PAIR : "配对2"
```

## 6. 目录结构

```
.
├── electron/
│   ├── main.ts              # 主进程入口
│   ├── preload.ts         # 预加载脚本
│   └── services/
│       ├── fileService.ts   # 文件系统服务
│       ├── exifService.ts  # EXIF读取服务
│       └── hashService.ts  # PHash计算服务
│       └── organizeService.ts # 照片整理服务
├── src/
│   ├── App.tsx            # React应用入口
│   ├── store/
│   │   └── usePhotoStore.ts  # zustand状态管理
│   ├── components/
│   │   ├── Sidebar.tsx      # 左侧控制面板
│   │   ├── PhotoGrid.tsx    # 照片网格
│   │   ├── PhotoCard.tsx    # 照片卡片
│   │   ├── DetailPanel.tsx  # 右侧详情面板
│   │   ├── DuplicateCard.tsx # 重复照片卡片
│   │   └── ProgressBar.tsx  # 进度条组件
│   ├── hooks/
│   │   └── useIpc.ts      # IPC调用hook
│   └── types/
│       └── index.ts         # 类型定义
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## 7. PHash算法实现说明

感知哈希（Perceptual Hash）算法流程：
1. 使用sharp将图片缩小为32x32灰度图
2. 转换为灰度
3. 计算DCT（离散余弦变换）
4. 提取8x8 DCT系数矩阵
5. 计算均值，将每个系数与均值比较生成64位哈希
6. 使用汉明距离计算两张图片哈希的相似度

汉明距离阈值：
- 距离 ≤ 5：高度相似（疑似重复）
- 距离 6-10：中度相似
- 距离 > 10：不相似

