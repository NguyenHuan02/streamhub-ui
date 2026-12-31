import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { AgentUpgradeRequest } from '../models/agent-upgrade.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class AgentUpgradeService {
  private http = inject(HttpClient);
  private baseUrl = environment.apiUrl + '/users/upgrade-requests';

  submitRequest(channelName: string, reason: string): Observable<AgentUpgradeRequest> {
    return this.http.post<AgentUpgradeRequest>(this.baseUrl, { channelName, reason });
  }

  getAllRequests(): Observable<AgentUpgradeRequest[]> {
    return this.http.get<AgentUpgradeRequest[]>(this.baseUrl);
  }

  getMyStatus(): Observable<AgentUpgradeRequest> {
    return this.http.get<AgentUpgradeRequest>(`${this.baseUrl}/my-status`);
  }

  approveRequest(id: number, note?: string): Observable<AgentUpgradeRequest> {
    return this.http.put<AgentUpgradeRequest>(`${this.baseUrl}/${id}/approve`, { note: note || 'Đã duyệt nâng cấp lên Creator Agent.' });
  }

  rejectRequest(id: number, note?: string): Observable<AgentUpgradeRequest> {
    return this.http.put<AgentUpgradeRequest>(`${this.baseUrl}/${id}/reject`, { note: note || 'Yêu cầu chưa đủ điều kiện.' });
  }
}
