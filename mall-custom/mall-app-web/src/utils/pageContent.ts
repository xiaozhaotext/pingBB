import { reactive } from 'vue'

// H5 与小程序读取后台总控发布的同一份内容，不按平台保存副本。
export const pageContent = reactive({
  pickHeading: '自选区旅游活动',
  pickItemSub: '查看活动规则与旅游正品',
  consumeRouteTitle: '旅游路线',
  consumeRouteDescription: '选一个主题，开启你的旅程',
})
let pending: Promise<void> | undefined
export function refreshPageContent(): Promise<void> {
  if (pending) return pending
  pending = new Promise<void>(resolve => {
    uni.request({
      url: 'https://zhiyoumei.com.cn/static/festive-home/home-copy.json?t=' + Date.now(),
      method: 'GET', timeout: 8000,
      success(response) {
        if (response.statusCode !== 200) return
        let data: any = response.data
        try { if (typeof data === 'string') data = JSON.parse(data) } catch { return }
        if (!data || typeof data !== 'object' || Array.isArray(data)) return
        for (const key of Object.keys(pageContent) as (keyof typeof pageContent)[]) {
          const value = data[key]
          if (typeof value === 'string' && value.trim() && [...value.trim()].length <= 80 && !/[\x00-\x1f]/.test(value)) pageContent[key] = value.trim()
        }
      },
      complete: () => resolve(),
    })
  }).finally(() => { pending = undefined })
  return pending
}
