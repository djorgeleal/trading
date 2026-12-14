export default async function handler(req, res) {
  const apiKey = process.env.TWELVE_DATA_API_KEY;
  const tf = req.query.tf || '5m';
  const intervalMap = { '1m': '1min', '3m': '5min', '5m': '5min', '15m': '15min', '4h': '4h' };

  if (!apiKey) {
    return res.status(200).json({ candles: [] }); // El frontend usa su serie limpia de respaldo
  }

  try {
    const url = `https://api.twelvedata.com/time_series?symbol=XAU/USD&interval=${intervalMap[tf] || '5min'}&outputsize=150&apikey=${apiKey}`;
    const r = await fetch(url);
    const json = await r.json();
    if (!json.values) return res.status(200).json({ candles: [] });

    const candles = json.values.reverse().map(v => ({
      time: Math.floor(new Date(v.datetime + 'Z').getTime() / 1000),
      open: parseFloat(v.open),
      high: parseFloat(v.high),
      low: parseFloat(v.low),
      close: parseFloat(v.close)
    }));

    return res.status(200).json({ candles });
  } catch (e) {
    return res.status(200).json({ candles: [] });
  }
}