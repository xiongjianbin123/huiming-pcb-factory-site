import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ts from '../node_modules/typescript/lib/typescript.js';

const source=readFileSync(new URL('../src/showroom/productCatalog.ts',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {filterProducts}=await import('data:text/javascript;base64,'+Buffer.from(compiled).toString('base64'));
const products=JSON.parse(readFileSync(new URL('../public/data/products.json',import.meta.url),'utf8'));

test('all 39 published models participate in series filtering',()=>{
 assert.equal(filterProducts(products,'','').length,39);
 const counts={'玄铭':7,'玄锜':7,'玄鲲':4,'玄御':4,'玄宇':5,'玄缡':12};
 for(const [family,count] of Object.entries(counts))assert.equal(filterProducts(products,'',family).length,count);
});
test('combined series and model search finds only the correct hardware variant',()=>{
 assert.equal(filterProducts(products,'xl-sen-ws01','玄缡')[0].id,'XL-SEN-WS01');
 assert.equal(filterProducts(products,'温湿度','玄铭').length,0);
 assert.equal(filterProducts(products,'玄铭 三相','')[0].model,'T-SM-DW-HTGX');
 assert.equal(filterProducts(products,'不存在的产品','').length,0);
 assert.equal(filterProducts(products,'XYV-Q(N)-PT-IR/A-400-P','玄宇').length,1);
});
