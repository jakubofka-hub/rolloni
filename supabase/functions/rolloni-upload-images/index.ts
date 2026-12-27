// ROLLONI GitHub image upload. No database or object-storage writes.
const ORIGIN = "https://jakubofka-hub.github.io";
const REPOSITORY = "jakubofka-hub/rolloni";
const PREFIX = "assets/uploads/";
const MAX_FILE = 900 * 1024;
const MAX_BATCH = 3 * 1024 * 1024;
const MAX_BODY = 4_300_000;
const HEX = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), x => x.toString(16).padStart(2, "0")).join("");
class PublicError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}
type ImageFile = { path: string; base64: string; sha: string };
type Settings = { env: (key: string) => string | undefined; fetch: typeof fetch };
const cors = { "Access-Control-Allow-Origin": ORIGIN, "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Cache-Control": "no-store" };
const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const branchSpecs = [{ branch: "develop", prefix: "dist/" }, { branch: "gh-pages", prefix: "" }];
async function decodeFiles(raw: unknown): Promise<ImageFile[]> {
  if (!Array.isArray(raw) || !raw.length || raw.length > 10) throw new PublicError(400, "Invalid image batch.");
  const seen = new Set<string>(); const files: ImageFile[] = []; let total = 0;
  for (const f of raw) {
    if (!f || typeof f.path !== "string" || !/^assets\/uploads\/[a-f0-9]{64}\.webp$/.test(f.path) ||
        typeof f.base64 !== "string" || f.base64.length > Math.ceil(MAX_FILE / 3) * 4 ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(f.base64) || seen.has(f.path))
      throw new PublicError(400, "Invalid image path or size.");
    let bin: string; try { bin = atob(f.base64); } catch { throw new PublicError(400, "Invalid image encoding."); }
    const bytes = Uint8Array.from(bin, x => x.charCodeAt(0));
    if (bytes.length < 20 || bytes.length > MAX_FILE || bin.slice(0,4)!=="RIFF" || bin.slice(8,12)!=="WEBP" ||
        !["VP8 ","VP8L","VP8X"].includes(bin.slice(12,16)) ||
        new DataView(bytes.buffer).getUint32(4,true)!==bytes.length-8)
      throw new PublicError(400, "Only valid WebP files are accepted.");
    total += bytes.length; if (total > MAX_BATCH) throw new PublicError(413,"Image batch exceeds limit.");
    const digest = HEX(await crypto.subtle.digest("SHA-256", bytes));
    if (f.path !== PREFIX + digest + ".webp") throw new PublicError(400, "Image hash mismatch.");
    const header = new TextEncoder().encode("blob " + bytes.length + "\0"), git = new Uint8Array(header.length+bytes.length);
    git.set(header); git.set(bytes,header.length);
    const sha = HEX(await crypto.subtle.digest("SHA-1",git));
    seen.add(f.path); files.push({path:f.path,base64:f.base64,sha});
  }
  return files;
}
export function createHandler(settings: Settings) {
  const net = settings.fetch;
  return async (req: Request): Promise<Response> => {
    if (req.headers.get("origin") !== ORIGIN) return reply(403,{error:"Origin not allowed."});
    if (req.method === "OPTIONS") return new Response(null,{status:204,headers:cors});
    if (req.method !== "POST") return reply(405,{error:"Method not allowed."});
    try {
      const bearer = req.headers.get("authorization");
      if (!bearer || !/^Bearer [A-Za-z0-9_.-]+$/i.test(bearer)) throw new PublicError(401,"Sign in as an administrator.");
      const base = settings.env("SUPABASE_URL");
      let key = settings.env("ROLLONI_PUBLIC_KEY") || settings.env("SUPABASE_ANON_KEY");
      try { key = JSON.parse(settings.env("SUPABASE_PUBLISHABLE_KEYS")||"{}").default || key; } catch {}
      if (!base || !key) throw new PublicError(503,"Supabase authentication is not configured.");
      const authHeaders = { apikey:key, Authorization:bearer };
      const userResponse = await net(base+"/auth/v1/user",{headers:authHeaders,signal:AbortSignal.timeout(10000)});
      if (!userResponse.ok) throw new PublicError(401,"Invalid or expired session.");
      const user = await userResponse.json();
      const role = await net(base+"/rest/v1/rolloni_admins?select=user_id&user_id=eq."+encodeURIComponent(user.id),{headers:authHeaders,signal:AbortSignal.timeout(10000)});
      if (!role.ok) throw new PublicError(403,"Administrator access required.");
      const rows = await role.json();
      if (!Array.isArray(rows)||!rows.some(x=>x.user_id===user.id)) throw new PublicError(403,"Administrator access required.");
      const pat = settings.env("ROLLONI_GITHUB_TOKEN");
      if (!pat) throw new PublicError(503,"GitHub upload is not configured.");
      const declared = Number(req.headers.get("content-length")||0);
      if (declared>MAX_BODY) throw new PublicError(413,"Upload exceeds limit.");
      // Bound the bytes read even when the caller provides no Content-Length.
      const reader=req.body?.getReader();
      if(!reader) throw new PublicError(400,"Missing request body.");
      const chunks: Uint8Array[]=[];let size=0;
      for(;;){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>MAX_BODY){await reader.cancel();throw new PublicError(413,"Upload exceeds limit.");}chunks.push(value)}
      const bodyBytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bodyBytes.set(chunk,offset);offset+=chunk.length}
      let body;try{body=JSON.parse(new TextDecoder().decode(bodyBytes))}catch{throw new PublicError(400,"Invalid JSON.");}
      const files=await decodeFiles(body?.files);
      const github=async(path: string, method="GET", data?: unknown)=>{
        const result=await net("https://api.github.com/repos/"+REPOSITORY+path,{
          method,headers:{Authorization:"Bearer "+pat,Accept:"application/vnd.github+json","X-GitHub-Api-Version":"2022-11-28","Content-Type":"application/json","User-Agent":"ROLLONI-image-publisher"},
          ...(data===undefined?{}:{body:JSON.stringify(data)}),signal:AbortSignal.timeout(15000)
        });
        if(!result.ok)throw new PublicError(502,"GitHub rejected the image update ("+result.status+"). Check the repository token and retry.");
        return result.json();
      };
      const loadBranch=async(spec: {branch:string;prefix:string})=>{
        const ref=await github("/git/ref/heads/"+spec.branch);
        const head=ref.object.sha;
        const commit=await github("/git/commits/"+head);
        const tree=await github("/git/trees/"+commit.tree.sha+"?recursive=1");
        if(tree.truncated)throw new PublicError(503,"Repository tree is too large to inspect safely.");
        const entries=new Map(tree.tree.map((item:{path:string;sha:string;type:string})=>[item.path,item]));
        const missing=files.filter(f=>{
          const existing=entries.get(spec.prefix+f.path) as {sha:string;type:string}|undefined;
          if(existing&&(existing.type!=="blob"||existing.sha!==f.sha))throw new PublicError(409,"An existing image has a conflicting hash.");
          return !existing;
        });
        return {...spec,head,tree:commit.tree.sha,missing};
      };
      const branches=await Promise.all(branchSpecs.map(loadBranch));
      const blobs=new Map<string,ImageFile>();for(const branch of branches)for(const f of branch.missing)blobs.set(f.sha,f);
      for(const f of blobs.values()){
        const result=await github("/git/blobs","POST",{content:f.base64,encoding:"base64"});
        if(result.sha!==f.sha)throw new PublicError(502,"GitHub returned an unexpected blob hash.");
      }
      const commits: Record<string,string>={};
      // Never force-push. A concurrent change aborts safely; retry reuses existing image blobs.
      for(const branch of branches){
        if(!branch.missing.length){commits[branch.branch]=branch.head;continue}
        const tree=await github("/git/trees","POST",{base_tree:branch.tree,tree:branch.missing.map(f=>({path:branch.prefix+f.path,mode:"100644",type:"blob",sha:f.sha}))});
        const commit=await github("/git/commits","POST",{message:"Add ROLLONI site images ("+branch.missing.length+")",tree:tree.sha,parents:[branch.head]});
        await github("/git/refs/heads/"+branch.branch,"PATCH",{sha:commit.sha,force:false});commits[branch.branch]=commit.sha;
      }
      return reply(200,{paths:files.map(f=>f.path),commits});
    } catch (err) {
      // Never echo credentials, raw upstream bodies or a request's image content.
      if (err instanceof PublicError) return reply(err.status,{error:err.message});
      return reply(502,{error:"Could not upload images. Retry; catalog has not been published."});
    }
  };
}
if (typeof Deno !== 'undefined') {
  Deno.serve(createHandler({env:(key)=>Deno.env.get(key),fetch:globalThis.fetch}));
}
