import { Router } from "express";
import { GetAlertsQueryParams } from "@workspace/api-zod";

const router = Router();

function haversineDistance(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function getMagnitudeAlertLevel(
  magnitude: number,
  distance: number | null,
): "green" | "yellow" | "orange" | "red" {
  if (magnitude >= 7.0) return "red";
  if (magnitude >= 6.0) return "orange";
  if (magnitude >= 5.0) {
    if (distance != null && distance < 200) return "orange";
    return "yellow";
  }
  if (magnitude >= 4.0) {
    if (distance != null && distance < 100) return "yellow";
    return "green";
  }
  return "green";
}

router.get("/alerts", async (req, res) => {
  const parseResult = GetAlertsQueryParams.safeParse(req.query);
  if (!parseResult.success) {
    res.status(400).json({ error: "Invalid query parameters" });
    return;
  }

  const { lat, lng, radius = 500 } = parseResult.data;

  try {
    const endTime = new Date().toISOString();
    const startTime = new Date(
      Date.now() - 7 * 24 * 60 * 60 * 1000,
    ).toISOString();

    const url = new URL(
      "https://earthquake.usgs.gov/fdsnws/event/1/query",
    );
    url.searchParams.set("format", "geojson");
    url.searchParams.set("starttime", startTime);
    url.searchParams.set("endtime", endTime);
    url.searchParams.set("minmagnitude", "4.0");
    url.searchParams.set("limit", "100");
    url.searchParams.set("orderby", "time");

    if (lat != null && lng != null) {
      url.searchParams.set("latitude", String(lat));
      url.searchParams.set("longitude", String(lng));
      url.searchParams.set("maxradiuskm", String(radius));
    }

    const response = await fetch(url.toString());
    if (!response.ok) {
      throw new Error(`USGS API error: ${response.status}`);
    }

    const data = (await response.json()) as {
      features: Array<{
        id: string;
        properties: {
          mag: number;
          place: string;
          time: number;
          alert: string | null;
          tsunami: number;
        };
        geometry: { coordinates: [number, number, number] };
      }>;
    };

    const alerts = data.features.map((f) => {
      const eqLat = f.geometry.coordinates[1];
      const eqLng = f.geometry.coordinates[0];
      const distance =
        lat != null && lng != null
          ? Math.round(haversineDistance(lat, lng, eqLat, eqLng))
          : null;

      const level = getMagnitudeAlertLevel(f.properties.mag, distance);

      let message = `M${f.properties.mag.toFixed(1)} earthquake near ${f.properties.place}`;
      if (f.properties.tsunami === 1) {
        message += " — Tsunami warning issued";
      }
      if (distance != null) {
        message += `. Approximately ${distance} km from your location.`;
      }

      return {
        id: f.id,
        earthquakeId: f.id,
        level,
        message,
        magnitude: f.properties.mag,
        place: f.properties.place,
        time: f.properties.time,
        distance,
      };
    });

    alerts.sort((a, b) => {
      const levelOrder = { red: 0, orange: 1, yellow: 2, green: 3 };
      const levelDiff = levelOrder[a.level] - levelOrder[b.level];
      if (levelDiff !== 0) return levelDiff;
      return b.time - a.time;
    });

    res.json(alerts);
  } catch (err) {
    req.log.error({ err }, "Failed to fetch alerts");
    res.status(500).json({ error: "Failed to fetch alert data" });
  }
});

export default router;
