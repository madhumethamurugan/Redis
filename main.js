const express = require("express");
const axios = require("axios");
const redis = require("redis");

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;
const KEY = process.env.KEY;

let client;

async function main() {
  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });

  try {
    client = await redis.createClient().connect();
    if (client.isReady) console.log("Redis client connected to the server");
  } catch (err) {
    console.log("Redis client not connected to the server: ", err);
  }

  try {
    app.get("/data", cache, getData);
  } catch (err) {
    console.log("Error in fetching data: ", err);
  }
}

async function getData(req, res) {
  try {
    console.log("Fetching data...");

    const data = await axios(
      `https://api.nytimes.com/svc/mostpopular/v2/viewed/1.json?api-key=${KEY}`
    );

    await client.set("news", JSON.stringify(data?.data?.results), { EX: 120 });

    res.send(sendData(data?.data?.results));
  } catch (err) {
    console.log(err);
    res.sendStatus(500);
  }
}

function sendData(data) {
  const results = [];
  for (const result of data) {
    results.push({
      title: result.title,
      abstract: result.abstract,
    });
  }
  return results;
}

async function cache(req, res, next) {
  const data = await client.get("news");

  if (data !== null) {
    res.send(sendData(JSON.parse(data)));
  } else {
    next();
  }
}

main();
