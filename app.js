// server.js
const express = require('express');
const axios = require('axios');
require('dotenv').config();

const app = express();
app.use(express.json());

// Endpoint: /route
app.post('/route', async (req, res) => {
  const { from, to } = req.body;

  try {
    // Geocode "from" and "to" into coordinates
    const geocode = async (place) => {
      const resp = await axios.get('https://api.openrouteservice.org/geocode/search', {
        params: { api_key: process.env.ORS_API_KEY, text: place }
      });

      if (!resp.data.features || resp.data.features.length === 0) {
        throw new Error(`No coordinates found for: ${place}`);
      }

      return resp.data.features[0].geometry.coordinates; // [lon, lat]
    };

    const fromCoords = await geocode(from);
    const toCoords = await geocode(to);

    // Request route
    const routeResp = await axios.post(
      'https://api.openrouteservice.org/v2/directions/driving-car',
      { coordinates: [fromCoords, toCoords] },
      {
        headers: {
          Authorization: `Bearer ${process.env.ORS_API_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const route = routeResp.data.routes[0].summary;

    res.json({
      from,
      to,
      distance_km: (route.distance / 1000).toFixed(2),
      duration_min: (route.duration / 60).toFixed(2)
    });
  } catch (err) {
    if (err.response) {
      console.error('ORS error:', err.response.data);
      res.status(err.response.status).json({
        error: 'Route calculation failed',
        details: err.response.data
      });
    } else {
      console.error(err.message);
      res.status(500).json({ error: 'Route calculation failed', details: err.message });
    }
  }
});

app.listen(3000, () => console.log('Server running on port 3000'));