import { buildCriminalInvestigationRoom } from "./criminal-investigation-room.js";
import { buildUndergroundServerFacility } from "./underground-server-facility.js";
import { buildDarkComputerWorkstation } from "./dark-computer-workstation.js";
import { buildBankVault } from "./bank-vault.js";
import { buildCorporateOffice } from "./corporate-office.js";
import { buildResidentialInterior } from "./residential-interior.js";
import { buildPoliceInterrogationRoom } from "./police-interrogation-room.js";
import { buildCityStreetNight } from "./city-street-night.js";
import { buildWarehouse } from "./warehouse.js";
import { buildSecurityControlRoom } from "./security-control-room.js";
import { buildUndergroundCorridor } from "./underground-corridor.js";
import { buildGeographicMapEnv } from "./geographic-map-env.js";
import { buildExteriorTransitBuilding } from "./exterior-transit-building.js";

export const ENVIRONMENTS = {
  "criminal-investigation-room": buildCriminalInvestigationRoom,
  "underground-server-facility": buildUndergroundServerFacility,
  "dark-computer-workstation": buildDarkComputerWorkstation,
  "bank-vault": buildBankVault,
  "corporate-office": buildCorporateOffice,
  "residential-interior": buildResidentialInterior,
  "police-interrogation-room": buildPoliceInterrogationRoom,
  "city-street-night": buildCityStreetNight,
  "warehouse": buildWarehouse,
  "security-control-room": buildSecurityControlRoom,
  "underground-corridor": buildUndergroundCorridor,
  "geographic-map-env": buildGeographicMapEnv,
  "exterior-transit-building": buildExteriorTransitBuilding,
};

export function createEnvironment(name) {
  const builder = ENVIRONMENTS[name] || ENVIRONMENTS["dark-computer-workstation"];
  return builder();
}

export function listEnvironments() {
  return Object.keys(ENVIRONMENTS);
}
