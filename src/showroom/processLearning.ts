/** Educational principles only. Approved machine recipes and limits remain in the formal SOP. */
export type ProcessKind = 'load'|'print'|'spi'|'place'|'reflow'|'aoi'|'dip'|'wave'|'solder'|'fct'|'ict';
export interface ProcessLesson { kind: ProcessKind; title: string; summary: string; stages: [string,string,string]; points: [string,string,string]; }
export const PROCESS_LESSONS: Record<string,ProcessLesson> = {
 'H-SOP-01': {kind:'load',title:'上板机操作',summary:'从板架逐片取板，把 PCB 平稳送入轨道。',stages:['板架定位','逐片送板','接驳输送'],points:['核对板件方向与轨道匹配','单片分离，避免叠板、碰板','与下游握手，停机时停止送料']},
 'H-SOP-02': {kind:'print',title:'印刷机操作',summary:'钢网对准焊盘，刮刀把锡膏转移到需要焊接的位置。',stages:['钢网对位','刮刀印刷','脱模检查'],points:['钢网与产品版本匹配','观察锡膏转移与印刷一致性','检查偏移、少锡与连锡']},
 'H-SOP-11': {kind:'spi',title:'SPI 锡膏检测',summary:'扫描焊盘上的锡膏形态，辅助识别印刷异常。',stages:['板件定位','光学扫描','异常复核'],points:['核对检测程序与产品','关注体积、高度、面积与位置','疑点复核后处置，保留记录']},
 'H-SOP-03': {kind:'place',title:'贴片机操作',summary:'取料、识别、定位，再将元器件放到对应焊盘。',stages:['供料与取料','识别与移动','精准放置'],points:['料号、供料位置与程序一致','检查器件极性和方向','关注贴装偏移、漏件与吸取异常']},
 'H-SOP-04': {kind:'reflow',title:'回流焊炉操作',summary:'板件通过连续温区，锡膏熔融后冷却形成焊点。',stages:['预热与升温','回流形成焊点','冷却出炉'],points:['温区颜色只表示原理','实际炉温曲线按产品工艺确认','关注输送稳定性及焊后质量']},
 'H-SOP-05': {kind:'aoi',title:'AOI 检查仪操作',summary:'通过成像检查器件与焊点外观，异常进入复核。',stages:['图像采集','特征比对','异常复核'],points:['检测程序与板件版本匹配','关注缺件、偏移及外观疑点','复核与处置后才能判断放行']},
 'H-SOP-06': {kind:'dip',title:'手工插件作业',summary:'通孔器件按方向装入 PCB，准备后续焊接。',stages:['器件核对','引脚入孔','装配检查'],points:['核对料号与器件极性','避免引脚变形及装配干涉','焊接前检查方向和贴合状态']},
 'H-SOP-07': {kind:'wave',title:'波峰焊操作',summary:'PCB 底面经过助焊、预热与焊料波峰，实现通孔焊接。',stages:['助焊与预热','板底接触波峰','冷却与检查'],points:['助焊、预热为焊接做好准备','观察流动波峰与板底接触','桥连、漏焊等异常需要复核']},
 'H-SOP-08': {kind:'solder',title:'手工焊接作业',summary:'针对适用焊点实施焊接或返修，完成后复检。',stages:['定位问题','受控焊接','清理与复检'],points:['确认问题和允许的返修工艺','控制加热，避免板件损伤','复检并记录处置过程']},
 'H-SOP-09': {kind:'fct',title:'FCT 功能测试',summary:'施加适用输入，验证产品功能、输出与通信响应。',stages:['连接与配置','运行测试','记录与复核'],points:['程序、夹具与产品型号匹配','覆盖确认的功能测试项目','失败与复测分别记录，不覆盖历史']},
 'H-SOP-10': {kind:'ict',title:'ICT 在线测试',summary:'探针接触测试点，建立电气检测通路。',stages:['夹具定位','探针接触','电气检查'],points:['测试点与夹具要匹配','关注开短路和适用元器件状态','异常复核后处置并保留记录']},
};
export function lessonFrame(seconds: number) {
 const elapsed = Math.max(0, Number.isFinite(seconds) ? seconds : 0) % 12;
 return { elapsed, stage: Math.min(2, Math.floor(elapsed/4)), progress: elapsed/12, local: (elapsed%4)/4 };
}
