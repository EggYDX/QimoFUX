# 期末题库刷题网站

纯静态期末刷题网站，支持 **GitHub Pages** 直接部署，适配 PC、平板与手机端。

## 目录结构

- `index.html` / `styles.css` / `app.js`：前端页面与交互逻辑
- `data/manifest.json`：学科清单索引
- `data/subjects/*.json`：各学科独立题库文件（共 5 科 593 题）

## 上传至 GitHub Pages

1. 将整个项目推送至 GitHub 仓库。
2. 在仓库 **Settings -> Pages** 中将 Source 设为对应分支根目录（`/`）。
3. 保存后即可通过分配的 `https://<username>.github.io/<repo>/` 在电脑、平板和手机上直接访问。

## 本地预览

```bash
python -m http.server 8080
```

随后访问 `http://localhost:8080`。

## 新增或更新学科题库

1. 在 `data/subjects/` 下新增或修改对应的 `.json` 文件，结构如下：

```json
{
  "id": "my-subject",
  "name": "新学科名称",
  "subtitle": "期末复习题库",
  "chapters": ["第一章"],
  "questions": [
    {
      "id": "unique-question-id",
      "chapter": "第一章",
      "type": "single",
      "typeLabel": "单选题",
      "stem": "题干内容",
      "options": [
        { "key": "A", "text": "选项 A" },
        { "key": "B", "text": "选项 B" }
      ],
      "answer": "A",
      "explanation": "解析（可选）"
    }
  ]
}
```

支持的 `type` 值：
- 客观题：`single`（单选）、`multiple`（多选）、`judge`（判断，选项固定 `A` 为对、`B` 为错）
- 主观题：`fill`（填空，需提供 `blanks` 整数表示空数）、`term`（名词解释）、`short`（简答）、`essay`（论述）、`comprehensive`（综合）

2. 在 `data/manifest.json` 的 `subjects` 数组中登记该文件即可生效。
