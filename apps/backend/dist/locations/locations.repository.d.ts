export declare class LocationsRepository {
    private findCountry;
    findStates(countryCode: string): import("countries-states-cities").IState[];
    findCities(countryCode: string, stateId: number): import("countries-states-cities").ICity[];
}
