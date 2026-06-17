import axios from 'axios'
const BASE = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api'
const api  = axios.create({ baseURL:BASE, timeout:30000 })

export const detectDisease = async (file) => {
  const fd = new FormData(); fd.append('image',file)
  const { data } = await axios.post(`${BASE}/detect`, fd, { headers:{'Content-Type':'multipart/form-data'}, timeout:30000 })
  return data
}
export const chat        = (msg,lang,ctx)  => api.post('/chat',{message:msg,language:lang,context:ctx}).then(r=>r.data)
export const getFarm     = ()              => api.get('/farm').then(r=>r.data)
export const getSector   = (id)            => api.get(`/farm/${id}`).then(r=>r.data)
export const getThreats  = (h,hum,t)      => api.get(`/threats?farm_health=${h}&humidity=${hum}&temp=${t}`).then(r=>r.data)
export const getWeather  = (lat,lon,reg)  => api.get(`/weather?lat=${lat}&lon=${lon}&region=${reg||''}`).then(r=>r.data)
export const getYield    = (crop,ha,hs,dp)=> api.get(`/yield?crop=${crop}&area_ha=${ha}&health_score=${hs}&disease_pressure=${dp}`).then(r=>r.data)
export const getCrops    = ()              => api.get('/crops').then(r=>r.data)
export const getHistory  = ()              => api.get('/history').then(r=>r.data)
export const clearHistory= ()              => api.delete('/history').then(r=>r.data)
export const getDashboard= ()              => api.get('/dashboard').then(r=>r.data)
export default api
