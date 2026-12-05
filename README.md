# 渡槽环游 · Aqueduct Atlas

六座世界著名渡槽的漫画风三维展厅：加尔桥、塞哥维亚渡槽、瓦伦斯渡槽、红旗渠、湍河渡槽、加州渡槽。

在线地址：**https://hhhbbj.github.io/aqueduct-atlas/**

拖动环绕，点发光的构件飞近看构造说明；右上角是实景照片卡，点开看大图与署名。

## 结构

```
index.html            页面
css/style.css         界面与漫画排版
js/main.js            场景、天空、镜头、热点、界面
js/models.js          六座渡槽的程序化建模
js/sites.js           文字、构件、实景照片信息
js/three.module.js    three.js r164
js/OrbitControls.js   轨道控制器
assets/photos/        实景照片
```

## 改内容

- 文字、数据、构件、照片：`js/sites.js`
- 几何模型：`js/models.js` 的 `BUILDERS`
- 界面配色：`css/style.css`

## 照片与许可

- 原创代码与程序化模型：MIT，见 `LICENSE`
- 实景照片：五张来自 Wikimedia Commons，CC BY-SA；湍河渡槽为网友供图（百度图片），许可未知，仅用于个人学习展示
- 完整署名见 `素材许可与署名.md`
