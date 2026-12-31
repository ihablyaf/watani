CREATE EXTENSION IF NOT EXISTS postgis;
CREATE TABLE IF NOT EXISTS watani_centres (
  code text PRIMARY KEY,
  population integer NOT NULL CHECK(population >= 0),
  position geometry(Point,4326) NOT NULL
);
CREATE INDEX IF NOT EXISTS watani_centres_geo ON watani_centres USING gist ((position::geography));
CREATE OR REPLACE FUNCTION watani_zone(lon float8, lat float8, rayon float8)
RETURNS TABLE(code text, habitants integer, metres float8) LANGUAGE sql STABLE AS $$
  WITH site AS (SELECT ST_SetSRID(ST_MakePoint(lon,lat),4326)::geography AS p)
  SELECT c.code,c.population,ST_Distance(c.position::geography,site.p,false)
  FROM watani_centres c CROSS JOIN site
  WHERE rayon BETWEEN 0 AND 150000 AND ST_DWithin(c.position::geography,site.p,rayon,false)
  ORDER BY 3,1
$$;
