import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
export default defineConfig({ plugins: [viteSingleFile(),{name:"local-model",configureServer(server){server.middlewares.use((req,_res,next)=>{if(req.url?.startsWith("/ai/"))req.url="/docs"+req.url;next()})}}], base: "./" });
