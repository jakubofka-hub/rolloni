// Safari fallback for @jsquash/webp 1.5.0 (Apache-2.0 / libwebp BSD).
import createEncoder from './webp_enc.js';
import {defaultOptions} from './meta.js';
let modulePromise;
export async function encode(image, quality){
  if(!modulePromise)modulePromise=createEncoder({noInitialRun:true}).catch(error=>{modulePromise=null;throw error});
  const module=await modulePromise;
  const result=module.encode(image.data,image.width,image.height,{...defaultOptions,quality:quality*100,method:3});
  if(!result?.length)throw Error('WebP encoding failed');
  return new Blob([result],{type:'image/webp'});
}
