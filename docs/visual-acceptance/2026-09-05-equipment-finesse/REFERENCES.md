# 设备精修依据与范围

本轮针对 76 台台账设备及第二 SMT 复用实例，增加按类型区分的机械与表面细节。保留台账身份、图纸布局、待核实 SPI 的暂停落位状态。屏幕内容为原创演示界面，标有 DEMO，不代表现场读数。

## 依据

- YS12：现场 IMG_6496.jpeg；本地《YS12_YS12F_YS12P 中文.pdf》第1页；[雅马哈原厂发布资料](https://global.yamaha-motor.com/jp/news/2008/0115/ys12_yg12.html)。修正斜面顶罩、送料底座与料盘轴向，保留十吸嘴机构。
- HELLER：本地《HELLER 1809EXL SPECS.pdf》第1页。原厂当前 [1809 MK7](https://hellerindustries.com/1809-reflow-oven/) 只作同类构造参考，没有替换为 MK7 外壳。
- RIGOL DSA875：[DSA800/E 原厂资料](https://www.rigol.com/dam/global/downloads/brochures/en/data-sheet/spectrum-analyzers/DSA800_DateSheet.pdf) 第2页，已查看正/侧/背面图。渲染尺寸修正为 361.6×178.8×128 mm；区分主屏、键区、旋钮及两个射频接口。
- UNI-T：[UTG932E 官方页](https://uni-trendus.com/products/utg932e)、[UPO1204X 官方产品列表](https://mall.uni-trend.com.cn/types/t000001?op_239018=UPO1204X%EF%BC%88%E5%9B%9B%E9%80%9A%E9%81%93+200M%E5%B8%A6%E5%AE%BD+2G%E9%87%87%E6%A0%B7%E7%8E%87%EF%BC%89&size=15&ty=%E6%95%B0%E5%AD%97%E7%A4%BA%E6%B3%A2%E5%99%A8)。示意面板分别具备双输出与四通道输入；没有宣称复刻原厂固件界面。
- R&S CMW100：[官方外观资料](https://scdn.rohde-schwarz.com/ur/pws/dl_downloads/pdm/cl_brochures_and_datasheets/fact_sheet/3609_0872_32/App_sheet_CMW100_v100.pdf) 第1页、[官方产品目录](https://cdn.rohde-schwarz.com/kr/downloads_31/2023_Product_guide_catalog_new_web.pdf) CMW100条目。纠正原高机柜误建模，尺寸354×112×394 mm，八个射频插口、侧把手、被动散热片，置于工作台。
- 手持万用表：[VICTOR 890C+ 同系列官方页面](https://www.victorinstruments.com/products/digital-multimeter-99)。改为手持壳体、顶面屏、旋转档位、插孔；MAX版本的逐项印字未核实，不冒充精确版本。
- 上下板机：[Manncorp BL 系列](https://www.manncorp.com/products/pcb-magazine-loader-bl-series)，仅作同类料框、调节与输送结构参考，不将其品牌/型号写入未知设备台账。
- 超声波清洗设备：[舒美 KQ-1000DE 产品页](https://www.kschaosheng.cn/m/view.php?aid=688)，按上盖、不锈钢机身、控制区、排液口表达，精确安装尺寸保留待核实边界。

## 实施与验收

- 全设备按材质合并新增静态细节，每台新增不超过6个硬件网格；不合并运动部件。
- 输送机：电机、轴承、调宽丝杆、调节轮、传感器；工作台：防静电台面、插座、测试夹具与电脑主机；机柜：板缝、螺钉、通风口、调平脚；仪器/工具：面板、接口、手柄、镜头调焦、量具刻度。
- 修复台式仪器单机取景漏算工作台高度、YS12侧挂屏取景边界、操作面屏幕/键区左右布局，以及料盘改轴向后的旋转轴问题。仪器前面板凸出深度按机身尺度收敛。
- 验收脚本 `scripts/verify-equipment-finesse.mjs` 逐台打开76台设备，检查新增细节、取景数据、浏览器异常，并保存侧视截图和4张总览。`results.json`记录实测绘制数据。
- `scripts/verify-factory-photo-details.mjs` 实测16组漫游方向、原SPI阻挡处通行、单机查看、小地图与87个仿真对象急停。

未有精确型号/实装照片的设备仍采用同类结构示意；本轮完成细节优化，不等同于76台设备均已完成现场扫描或毫米级复刻。没有变更设备朝向或线上发布。

最终自动检查：111项测试通过，生产构建通过；76台设备逐台渲染无页面异常。每台新增硬件网格不超过6个。全厂浏览器通行、16组W/A/S/D、小地图与急停回归通过。截图和JSON为本机实测，不代表目标设备性能或现场尺寸验收。
