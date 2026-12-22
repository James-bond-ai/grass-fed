# US places

`us-cities.json`: US cities and towns with a population of 50,000 or more, as `[name, state, population, lat, lng]`, largest first. Used to build the "Grass-fed beef near {city}" pages (`src/data/near.mjs`).

Source: GeoNames (https://www.geonames.org/), licensed CC BY 4.0, by way of the `all-the-cities` npm package version 3.1.0. Neighbourhood entries (GeoNames feature code PPLX) were left out, and "Lexington-Fayette" and "Washington, D.C." were renamed to "Lexington" and "Washington". Populations are GeoNames figures and are used only to put larger cities first; they are never shown on the site.

To regenerate: install `all-the-cities` in a scratch folder, keep `country === 'US'` and `population >= 50000`, drop `featureCode === 'PPLX'`, and write the same columns.
