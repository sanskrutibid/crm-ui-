import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';

export interface PinLookupResult {
  pincode: string;
  state: string;
  city: string;
  areas: string[];
}

/**
 * [NEW] Used by Employee Add / Edit "Location" section.
 *  - lookupPin(pin)  -> state + city + areas for a 6 digit PIN (auto-fill)
 *  - saveArea(...)   -> saves a manually typed area PERMANENTLY (Other option)
 * Backend: GET/POST /locations/areas
 */
@Injectable({ providedIn: 'root' })
export class AddressLookupService {
  private base = `${environment.apiUrl}/locations/areas`;

  constructor(private http: HttpClient) {}

  lookupPin(pincode: string): Observable<PinLookupResult> {
    const params = new HttpParams().set('pincode', pincode);
    return this.http.get<any>(this.base, { params }).pipe(
      map((res: any) => (res && res.data ? res.data : res) as PinLookupResult)
    );
  }

  saveArea(payload: { pincode: string; area: string; city?: string; state?: string }): Observable<any> {
    return this.http.post<any>(this.base, payload);
  }
}