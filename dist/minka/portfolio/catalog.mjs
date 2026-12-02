export const PAGE_SIZE=8;
export function selectWorks(works,{q='',category='all',software='all'}={}){
  const query=q.trim().toLocaleLowerCase();
  return works.filter(w=>(category==='all'||w.group===category)&&(software==='all'||(w.software||[]).includes(software))&&(!query||[w.title,w.category,w.description,w.objectLabel,...(w.software||[])].join(' ').toLocaleLowerCase().includes(query)));
}
export function paginate(works,page=1,size=PAGE_SIZE){
  const pages=Math.max(1,Math.ceil(works.length/size));
  page=Math.max(1,Math.min(pages,Math.floor(Number(page))||1));
  return {items:works.slice((page-1)*size,page*size),page,pages,total:works.length};
}
