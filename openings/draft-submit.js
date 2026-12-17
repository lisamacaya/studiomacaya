$('form').onsubmit=e=>{
 e.preventDefault();const d=new FormData(e.currentTarget);
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[d.get('name'),d.get('email'),'','Tell us about the space',d.get('space')].join('\n')],{type:'text/plain'}));
 a.download='Studio Macaya - conversation.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 $('output').textContent='Draft prepared for download. Nothing was sent.'
};
