import { FactoryLogo } from './FactoryLogo';
import { useEffect, useRef, useState } from 'react';
import { manufacturingUrl } from '@/config/platform';
import { filterProducts } from '@/showroom/productCatalog';
import type { XuanProduct } from '@/showroom/productCatalog';
import './ProductShowcase.css';

export function ProductShowcase({ onClose }: { onClose: () => void }) {
  const [products,setProducts]=useState<XuanProduct[]>([]), [error,setError]=useState(false), [retry,setRetry]=useState(0);
  const [selected,setSelected]=useState(new URLSearchParams(location.search).get('product') || '');
  const [family,setFamily]=useState(''), [query,setQuery]=useState(''), [detailsOpen,setDetailsOpen]=useState(false), [imageIndex,setImageIndex]=useState(0);
  const imageDialog=useRef<HTMLDialogElement>(null), hero=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const controller=new AbortController();setProducts([]);setError(false);
    fetch(`${import.meta.env.BASE_URL}data/products.json`,{signal:controller.signal,cache:'no-store'})
      .then(r=>{if(!r.ok)throw new Error('catalog');return r.json()})
      .then((data:XuanProduct[])=>{if(!Array.isArray(data)||!data.length)throw new Error('catalog');setProducts(data)})
      .catch(e=>{if(e.name!=='AbortError')setError(true)});
    return ()=>controller.abort();
  },[retry]);
  const filtered=filterProducts(products,query,family), product=filtered.find(p=>p.id===selected)||filtered[0];
  const families=[...new Set(products.map(p=>p.family))];
  const choose=(id:string)=>{setSelected(id);setDetailsOpen(false);setImageIndex(0);imageDialog.current?.close();const params=new URLSearchParams(location.search);params.set('view','products');params.set('product',id);history.replaceState(null,'','?'+params);hero.current?.scrollIntoView({block:'start',behavior:'instant'})};
  const selectedIndex=product?filtered.findIndex(p=>p.id===product.id):0;
  const gallery=product?.gallery||[], image=gallery[imageIndex]||product?.image;
  return <section className="product-showcase" aria-label="产品展示">
    <div className="product-top"><div className="product-brand"><FactoryLogo variant="wordmark" /><span>汇铭智造平台 / 生产基地 / 产品展示</span></div><button onClick={onClose}>返回三维基地 ↗</button></div>
    <header className="product-heading"><div><h1>玄系列硬件</h1><p>{products.length} 项产品 · {families.length} 个系列</p></div>{product&&<div className="product-pager"><button aria-label="上一款产品" onClick={()=>choose(filtered[(selectedIndex+filtered.length-1)%filtered.length].id)}>←</button><span aria-live="polite">{selectedIndex+1} / {filtered.length}</span><button aria-label="下一款产品" onClick={()=>choose(filtered[(selectedIndex+1)%filtered.length].id)}>→</button></div>}</header>
    <div className="xuan-catalog-controls"><div className="xuan-family-tabs" aria-label="产品系列筛选"><button aria-pressed={!family} onClick={()=>{setFamily('');setImageIndex(0);setDetailsOpen(false)}}>全部 <small>{products.length}</small></button>{families.map(f=><button key={f} aria-pressed={family===f} onClick={()=>{setFamily(f);setImageIndex(0);setDetailsOpen(false)}}>{f}<small>{products.filter(p=>p.family===f).length}</small></button>)}</div><label><span>查找产品</span><input aria-label="查找玄系列产品" value={query} onChange={e=>{setQuery(e.target.value);setImageIndex(0);setDetailsOpen(false)}} placeholder="产品名称、型号或系列" /></label></div>
    {error?<div className="xuan-catalog-empty" role="alert"><p>产品目录暂时无法读取。</p><button onClick={()=>setRetry(v=>v+1)}>重新读取</button></div>:!products.length?<p role="status">正在打开产品目录…</p>:!product?<div className="xuan-catalog-empty"><h2>没有匹配产品</h2><button onClick={()=>{setQuery('');setFamily('')}}>查看全部产品</button></div>:<>
      <div className="product-hero" ref={hero}><div className="product-copy"><span className="product-series">{product.family}系列{product.image_kind==='solution'?' · 架构方案':''}</span><h2>{product.official_name||product.name}</h2>{product.model&&<p className="product-model">{product.model}</p>}<p className="product-intro">{product.intro}</p><div className="product-tags">{product.tags.map(t=><span key={t}>{t}</span>)}</div><div className="xuan-product-actions"><button className="product-source" aria-expanded={detailsOpen} aria-controls="product-details" onClick={()=>setDetailsOpen(!detailsOpen)}>{detailsOpen?'收起技术资料':'查看技术资料'} {detailsOpen?'−':'＋'}</button>{manufacturingUrl&&<a href={`${manufacturingUrl}?section=products&product=${encodeURIComponent(product.id)}`} target="_blank" rel="noopener noreferrer">产品档案 ↗</a>}</div></div>
      <div className="xuan-product-gallery"><button className="product-visual" aria-label={`放大${product.official_name}图片`} onClick={()=>imageDialog.current?.showModal()}><span className="product-visual-label">{product.family}</span><img src={`${import.meta.env.BASE_URL}products/${image}`} alt={product.official_name} /><span className="product-zoom-hint">查看大图 ⤢</span></button>{gallery.length>1&&<div className="xuan-gallery-thumbs" aria-label="产品图片切换">{gallery.map((photo,i)=><button key={photo} aria-pressed={imageIndex===i} aria-label={`产品图片 ${i+1}`} onClick={()=>setImageIndex(i)}><img src={`${import.meta.env.BASE_URL}products/${photo}`} alt="" /></button>)}</div>}</div></div>
      <section id="product-details" className="xuan-technical-details" hidden={!detailsOpen} aria-label="产品技术资料"><header><h2>{product.official_name}</h2><span>{product.model||'型号待补充'}</span></header>{product.features.length>0&&<div className="xuan-feature-list">{product.features.map(f=><span key={f}>{f}</span>)}</div>}{product.tables.map((table,i)=><section key={i}><h3>{table.title}</h3><div className="xuan-spec-scroll"><table><tbody>{table.rows.map((row,j)=><tr key={j}>{row.map((cell,k)=><td key={k} colSpan={cell.colSpan} rowSpan={cell.rowSpan}>{cell.text}</td>)}</tr>)}</tbody></table></div></section>)}{product.diagrams.map(photo=><figure key={photo}><img loading="lazy" src={`${import.meta.env.BASE_URL}products/${photo}`} alt={`${product.official_name}组网示意`} /></figure>)}</section>
      <div className="product-collection-title"><h3>{family?`${family}系列`:'全部产品'}</h3><span>{filtered.length} 项</span></div><div className="product-grid">{filtered.map(p=><button key={p.id} className={`product-card ${p.id===product.id?'selected':''}`} aria-pressed={p.id===product.id} onClick={()=>choose(p.id)}><img loading="lazy" src={`${import.meta.env.BASE_URL}products/${p.image}`} alt="" /><div><small>{p.family}系列</small><strong>{p.official_name||p.name}</strong><span>{p.model}</span></div><b aria-hidden>{p.id===product.id?'✓':'→'}</b></button>)}</div>
      <dialog ref={imageDialog} className="product-image-dialog" aria-label={`${product.official_name}大图`} onClick={e=>{if(e.target===e.currentTarget)imageDialog.current?.close()}}><div className="product-dialog-top"><div><strong>{product.official_name}</strong><span>{product.model}</span></div><button autoFocus aria-label="关闭大图" onClick={()=>imageDialog.current?.close()}>关闭 ×</button></div><img src={`${import.meta.env.BASE_URL}products/${image}`} alt={product.official_name} /></dialog>
    </>}
  </section>;
}
