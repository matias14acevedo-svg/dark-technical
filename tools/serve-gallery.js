#!/usr/bin/env node
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
const base=path.resolve(".");
const port=Number(process.env.PORT)||4173;
http.createServer((req,res)=>{
 const pathname=decodeURIComponent((req.url||"/").split("?")[0]);
 const file=path.resolve(base,"."+pathname);
 if(!file.startsWith(base+path.sep) && file!==base){res.writeHead(403);return res.end("Forbidden");}
 const target=fs.existsSync(file)&&fs.statSync(file).isDirectory()?path.join(file,"index.html"):file;
 if(!fs.existsSync(target)){res.writeHead(404);return res.end("Not found");}
 const ext=path.extname(target);
 const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".svg":"image/svg+xml",".json":"application/json"};
 res.writeHead(200,{"Content-Type":types[ext]||"application/octet-stream"});
 fs.createReadStream(target).pipe(res);
}).listen(port,()=>console.log(`Dark Technical gallery: http://localhost:${port}/gallery/
Dark Technical editor:  http://localhost:${port}/editor/`));
