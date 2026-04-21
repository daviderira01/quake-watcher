import { Router } from "express";
import {
  GetEarthquakesQueryParams,
  GetEarthquakeStatsQueryParams,
  GetEarthquakeByIdParams,
} from "@workspace/api-zod";

const router = Router();

interface USGSFeature {
  id: string;
  properties: {
    mag: number;
    place: string;
    time: number;
    updated: number;
    url: string;
    detail: string;
    felt: number | null;
    cdi: number | null;
    mmi: number | null;
    alert: string | null;
    status: string;
    tsunami: number;
    sig: number;
    net: string;
    code: string;
    ids: string;
    sources: string;
    types: string;
    nst: number | null;
    dmin: number | null;
    rms: number | null;
    gap: number | null;
    magType: string;
    type: string;
    title: string;
  };
  geometry: {
    coordinates: [number, number, number];
  };
}

async function fetchUSGSEarthquakes(params: {
  minMagnitude: number;
  limit: number;
  days: number;
  lat?: number | null;
  lng?: number | null;
  radius?: number | null;
}) {
  const endTime = new Date().toISOString();
  const startTime = new Date(
    Date.now() - params.days * 24 * 60 * 60 * 1000,
  ).toISOString();

  const url = new URL(
    "https://earthquake.usgs.gov/fdsnws/event/1/query",
  );
  url.searchParams.set("format", "geojson");
  url.searchParams.set("starttime", startTime);
  url.searchParams.set("endtime", endTime);
  url.searchParams.set("minmagnitude", String(params.minMagnitude));
  url.searchParams.set("limit", String(Math.min(params.limit, 500)));
  url.searchParams.set("orderby", "time");

  if (params.lat != null && params.lng != null && params.radius != null) {
    url.searchParams.set("latitude", String(params.lat));
    url.searchParams.set("longitude", String(params.lng));
    url.searchParams.set("maxradiuskm", String(params.radius));
  }

  const response = await fetch(url.toString());
  if (!response.ok) {
    throw new Error(`USGS API error: ${response.status}`);
  }

  const data = (await response.json()) as { features: USGSFeature[] };
  return data.features.map((f) => ({
    id: f.id,
    magnitude: f.properties.mag,
    place: f.properties.place,
    time: f.properties.time,
    updated: f.properties.updated,
    url: f.properties.url,
    detail: f.properties.detail,
    felt: f.properties.felt,
    cdi: f.properties.cdi,
    mmi: f.properties.mmi,
    alert: f.properties.alert,
    status: f.properties.status,
    tsunami: f.properties.tsunami,
    sig: f.properties.sig,
    net: f.properties.net,
    code: f.properties.code,
    ids: f.properties.ids,
    sources: f.properties.sources,
    types: f.properties.types,
    nst: f.properties.nst,
    dmin: f.properties.dmin,
    rms: f.properties.rms,
    gap: f.properties.gap,
    magType: f.properties.magType,
    type: f.properties.type,
    title: f.properties.title,
    latitude: f.geometry.coordinates[1],
    longitude: f.geometry.coordinates[0],
    depth: f.geometry.coordinates[2],
  }));
}

router.get("/earthquakes", async (req, res) => {
  const parseResult = GetEarthquakesQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }

  const {
    minMagnitude = 2.5,
    limit = 50,
    days = 7,
    lat,
    lng,
    radius,
  } = parseResult.data;

  try {
    const earthquakes = await fetchUSGSEarthquakes({
      minMagnitude,
      limit,
      days,
      lat,
      lng,
      radius,
    });
    res.json(earthquakes);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch earthquakes");
    res.status(500).json({ error: "Failed to fetch earthquake data" });
  }
});

router.get("/earthquakes/stats", async (req, res) => {
  const parseResult = GetEarthquakeStatsQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }

  const { days = 7 } = parseResult.data;

  try {
    const earthquakes = await fetchUSGSEarthquakes({
      minMagnitude: 1.0,
      limit: 500,
      days,
    });

    const magnitudes = earthquakes.map((e) => e.magnitude);
    const totalCount = earthquakes.length;
    const avgMagnitude =
      totalCount > 0
        ? magnitudes.reduce((a, b) => a + b, 0) / totalCount
        : 0;
    const maxMagnitude = totalCount > 0 ? Math.max(...magnitudes) : 0;
    const minMagnitude = totalCount > 0 ? Math.min(...magnitudes) : 0;

    const majorCount = earthquakes.filter((e) => e.magnitude >= 7.0).length;
    const moderateCount = earthquakes.filter(
      (e) => e.magnitude >= 5.0 && e.magnitude < 7.0,
    ).length;
    const minorCount = earthquakes.filter((e) => e.magnitude < 5.0).length;
    const tsunamiCount = earthquakes.filter((e) => e.tsunami === 1).length;

    const byDayMap = new Map<
      string,
      { count: number; maxMagnitude: number }
    >();
    for (let i = 0; i < days; i++) {
      const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split("T")[0];
      byDayMap.set(dateStr, { count: 0, maxMagnitude: 0 });
    }

    for (const eq of earthquakes) {
      const dateStr = new Date(eq.time).toISOString().split("T")[0];
      const existing = byDayMap.get(dateStr);
      if (existing) {
        existing.count += 1;
        existing.maxMagnitude = Math.max(
          existing.maxMagnitude,
          eq.magnitude,
        );
      }
    }

    const byDay = Array.from(byDayMap.entries())
      .map(([date, data]) => ({ date, ...data }))
      .sort((a, b) => a.date.localeCompare(b.date));

    res.json({
      totalCount,
      avgMagnitude: Math.round(avgMagnitude * 100) / 100,
      maxMagnitude,
      minMagnitude,
      majorCount,
      moderateCount,
      minorCount,
      tsunamiCount,
      byDay,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch earthquake stats");
    res.status(500).json({ error: "Failed to fetch earthquake statistics" });
  }
});

router.get("/earthquakes/:id", async (req, res) => {
  const parseResult = GetEarthquakeByIdParams.safeParse(req.params);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid parameters" });
    return;
  }

  const { id } = parseResult.data;

  try {
    const response = await fetch(
      `https://earthquake.usgs.gov/earthquakes/feed/v1.0/detail/${id}.geojson`,
    );
    if (!response.ok) {
      res.status(404).json({ error: "Earthquake not found" });
      return;
    }

    const f = (await response.json()) as USGSFeature;
    res.json({
      id: f.id,
      magnitude: f.properties.mag,
      place: f.properties.place,
      time: f.properties.time,
      updated: f.properties.updated,
      url: f.properties.url,
      detail: f.properties.detail,
      felt: f.properties.felt,
      cdi: f.properties.cdi,
      mmi: f.properties.mmi,
      alert: f.properties.alert,
      status: f.properties.status,
      tsunami: f.properties.tsunami,
      sig: f.properties.sig,
      net: f.properties.net,
      code: f.properties.code,
      ids: f.properties.ids,
      sources: f.properties.sources,
      types: f.properties.types,
      nst: f.properties.nst,
      dmin: f.properties.dmin,
      rms: f.properties.rms,
      gap: f.properties.gap,
      magType: f.properties.magType,
      type: f.properties.type,
      title: f.properties.title,
      latitude: f.geometry.coordinates[1],
      longitude: f.geometry.coordinates[0],
      depth: f.geometry.coordinates[2],
    });
  } catch (err) {
    req.log.error({ err }, "Failed to fetch earthquake by ID");
    res.status(500).json({ error: "Failed to fetch earthquake" });
  }
});

export default router;
