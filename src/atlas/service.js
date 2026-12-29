import graph from './graph.js?raw'
import { media } from '../places.js'
let worker,
  waiting = new Map(),
  seq = 0,
  ready,
  topology,
  base
export async function unzip(file) {
  const res = await fetch(media('/' + file + '.bin'))
  if (!res.ok) throw Error('Missing ' + file + ' data')
  const raw = await res.arrayBuffer()
  if (new Uint8Array(raw)[0] !== 31) return raw
  return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
export function backdrop() {
  return (base ??= unzip('basemap')
    .then((b) => JSON.parse(new TextDecoder().decode(b)))
    .catch((e) => {
      base = null
      throw e
    }))
}
export function loadRoads() {
  if (ready) return ready
  const isLite =
    typeof document !== 'undefined' && document.documentElement.classList.contains('tier-lite')
  const roadAsset = isLite ? 'roads-skeleton' : 'roads'
  ready = unzip(roadAsset)
    .catch(() => (isLite ? unzip('roads') : Promise.reject(Error('Missing roads data'))))
    .then(
      (raw) =>
        new Promise((resolve, reject) => {
          const script =
            graph.replace('export function network', 'function network') +
            `
let net
self.onmessage=({data:{id,job,args}})=>{
 try{
 if(job==='init'){net=network(args);const g=net.geometry;self.postMessage({id,r:g});return}
 self.postMessage({id,r:net[job](args)})
 }catch(e){self.postMessage({id,error:e.message})}
}`
          const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }))
          worker = new Worker(url)
          URL.revokeObjectURL(url)
          worker.onmessage = ({ data: { id, r, error } }) => {
            const pair = waiting.get(id)
            if (pair) {
              waiting.delete(id)
              error ? pair.reject(Error(error)) : pair.resolve(r)
            }
          }
          worker.onerror = () => {
            for (const p of waiting.values()) p.reject(Error('Road engine unavailable. Reload to retry.'))
            waiting.clear()
            worker?.terminate()
            worker = null
            ready = null
          }
          waiting.set(0, {
            resolve: (g) => {
              topology = g
              resolve(g)
            },
            reject,
          })
          worker.postMessage({ job: 'init', id: 0, args: raw }, [raw])
        }),
    )
    .catch((e) => {
      ready = null
      throw e
    })
  return ready
}
export async function calculate(job, args) {
  if (!topology || !worker) await loadRoads()
  return new Promise((resolve, reject) => {
    waiting.set(++seq, { resolve, reject })
    worker.postMessage({ id: seq, job, args })
  })
}
