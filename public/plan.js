export function missing(rows){
 return rows.filter(r=>['未交','待补交'].includes(r.state))
}
export const states=['未交','待核验','待补交','已收齐']
export function csv(rows){
 const quote=v=>'"'+String(v).replace(/^[=+@\-\t\r]/,"'$&").replaceAll('"','""')+'"'
 return '\ufeff'+[['名单','状态','提交次数','退回意见'],...rows.map(r=>[r.name,r.state,r.version,r.note])].map(line=>line.map(quote).join(',')).join('\r\n')
}

