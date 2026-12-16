const url='';
const demoProducts=[{id:1,name:'Saco de rafia (demo)',fabric_type:'Rafia',capacity_kg:25,price:2.5,is_active:true, description:'Producto de muestra', stock:10,stock_total:10,stock_reserved:0,stock_real:10,width_cm:40,length_cm:60},{id:2,name:'Saco de yute (demo)',fabric_type:'Yute',capacity_kg:15,price:3.5,is_active:true,description:'Producto de muestra',stock:10,stock_total:10,stock_reserved:0,stock_real:10,width_cm:40,length_cm:60},{id:3,name:'Saco de malla (demo)',fabric_type:'Malla',capacity_kg:10,price:1.5,is_active:true,description:'Producto de muestra',stock:10,stock_total:10,stock_reserved:0,stock_real:10,width_cm:40,length_cm:60}];
const demoCategories=[{id:1,name:'Rafia',description:'Categoría de ejemplo',image:'/img/categories/sacos-rafia.jpg',is_active:true},{id:2,name:'Yute',description:'Categoría de ejemplo',image:'/img/categories/sacos-yute.jpg',is_active:true},{id:3,name:'Malla',description:'Categoría de ejemplo',image:'/img/categories/sacos-malla.jpg',is_active:true}];
const demo={products:demoProducts,categories:demoCategories,categories_products:demoProducts.map(p=>({category_id:p.id,product_id:p.id})),product_images:['saco-rafia-grano.png','saco-yute-cordon.png','saco-malla-hortalizas.png'].map((filename,i)=>({id:i+1,product_id:i+1,filename})),sales:[],products_sales:[]};
async function getData(_, path) {const loc=new URL(path,'https://demo.invalid/');const [resource,id]=loc.pathname.slice(1).split('/');let rows=demo[resource]||[];if(id)return rows.find(r=>String(r.id)===id)||null;return rows.filter(r=>[...loc.searchParams].every(([k,v])=>String(r[k])===v));}
async function getIdData(_,path,id){return getData(_,path+'/'+id);}
async function addData(){return null;}
async function updateData(){return null;}
async function delData(){return null;}
function thereIsUser(){return false;}
function tancarSessio(){window.location.href='/sacatge-pages/';}
