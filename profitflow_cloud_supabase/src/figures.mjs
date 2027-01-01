export const pennies=v=>Math.round(Number(v||0)*100)
export function figures(orders,costs){
 let sales=0,fees=0,goods=0,spend=0,missing=0,refunds=0
 for(const o of orders){
  refunds+=pennies(o.pp_refund)
  sales+=pennies(o.sale_price)-pennies(o.pp_refund)
  fees+=pennies(o.fees)+pennies(o.shipping)
  if(o.pp_unit_cost==null)missing++
  goods+=pennies(o.pp_unit_cost)*(Number(o.quantity||0)-Number(o.pp_returned||0))
 }
 for(const c of costs)if(!c.pp_stock_purchase)spend+=pennies(c.amount)
 const profit=sales-fees-spend-goods
 return {revenue:sales/100,profit:profit/100,costTotal:spend/100,fees:fees/100,goods:goods/100,refunds:refunds/100,missing,margin:sales>0?profit/sales*100:0,averageOrder:orders.length?sales/100/orders.length:0,totalOrders:orders.length}
}
