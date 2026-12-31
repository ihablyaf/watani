// Independent geospatial verification of the app's population estimate. No citizen data.
import {PGlite} from "@electric-sql/pglite";
import {postgis} from "@electric-sql/pglite-postgis";
import assert from "node:assert/strict";
import places from "../../data/places.json" with {type:"json"};
import anchors from "../../data/anchors.json" with {type:"json"};
import {at,coverage} from "../../planning.js";
import {readFile} from "node:fs/promises";
const db=new PGlite({extensions:{postgis}});
const communes=Object.keys(anchors).filter(k=>k.length>6&&places[k]).map(id=>{
 const [lon,lat]=at(anchors[id]);return {id,lon,lat,population:places[id].pop}
});
try {
 await db.exec(await readFile(new URL("schema.sql",import.meta.url),"utf8"));
 await db.query("INSERT INTO watani_centres SELECT id,population,ST_SetSRID(ST_MakePoint(lon,lat),4326) FROM jsonb_to_recordset($1::jsonb) AS centres(id text,population int,lon float8,lat float8)",[JSON.stringify(communes)]);
 assert.equal(communes.length,1502);
 const targets=process.argv.length>2?process.argv.slice(2):["07.351.01.0","07.351.05.05"];
 for(const id of targets){
  if(!anchors[id])throw Error("Code territorial sans point de référence");
  const point=at(anchors[id]);
  const result=await db.query("SELECT * FROM watani_zone($1,$2,$3)",[...point,15000]);
  const expected=coverage(point,15,3000000,25000,places,anchors);
  assert.deepEqual(result.rows.map(x=>x.code).sort(),expected.rows.map(r=>r.id).sort());
  console.log(places[id].name,result.rows.length,"communes à 15 km,",expected.population,"habitants théoriques");
 }
} finally {await db.close()}
