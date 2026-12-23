/** Serve one built page over local http. Chromium now and then loses
 * localStorage when a file:// page reloads, with or without the game in it,
 * so checks that reload the game must not open it as a file. */
const http=require('node:http'),fs=require('node:fs');
module.exports=async file=>{
 const page=fs.readFileSync(file);
 const server=http.createServer((_q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(page);});
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 return {url:'http://127.0.0.1:'+server.address().port+'/',close:()=>{server.closeAllConnections();server.close();}};
};
