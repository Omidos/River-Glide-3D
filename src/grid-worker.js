import {grid} from "@@grid.js@@";
self.onmessage=({data:{id,i,j,q,stage}})=>{
 const data=grid(i,j,q,stage);
 self.postMessage({id,data},Object.values(data).map(a=>a.buffer));
};
