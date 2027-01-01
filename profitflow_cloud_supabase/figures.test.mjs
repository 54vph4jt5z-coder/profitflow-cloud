import {figures} from "./src/figures.mjs"
import assert from "node:assert/strict"
const sale={sale_price:80,fees:3,shipping:2,quantity:2,pp_unit_cost:10,pp_refund:20,pp_returned:1}
assert.equal(figures([sale],[]).profit,45)
assert.equal(figures([sale],[{amount:10,pp_stock_purchase:true},{amount:0.01}]).profit,44.99)
assert.equal(figures([{...sale,pp_unit_cost:null}],[]).missing,1)
assert.equal(figures([{...sale,pp_returned:0}],[]).profit,35)
assert.equal(figures([],[{amount:5}]).profit,-5)
