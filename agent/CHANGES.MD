# Change Report

## Error

The script crashed while requesting weather data for Patiala. The wttr.in API returned **HTTP 500** with:

`ERR003: unknown option: formate`

## Cause

The weather URL in `04_cot_tool.js` used the misspelled query parameter `formate` instead of `format`.

The URL contained:

```text
https://wttr.in/patiala?formate=%C=%t
```

wttr.in does not recognize `formate`, so it rejected the request and no tool result was returned.

## Changes Made

- Changed `formate` to `format` in the weather API URL.
- Encoded the city name and removed extra whitespace.
- Added validation to ensure `getWeatherData` receives a non-empty string.
- Added Axios error handling with HTTP status and response details.
- Added validation for model responses missing the required `step` field.
- Added handling for unknown tool names.
- Added a top-level promise error handler so unexpected failures exit with a clear error.
