import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Observable, catchError, finalize, shareReplay, switchMap, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

let refreshRequest$: Observable<unknown> | null = null;

export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  const token = auth.getStoredToken();
  const isRefreshRequest = req.url.includes('/auth/refresh');
  const isAuthRequest = req.url.includes('/auth/login') || req.url.includes('/auth/register') || isRefreshRequest;

  const isFormData = typeof FormData !== 'undefined' && req.body instanceof FormData;
  const baseHeaders: Record<string, string> = { Accept: 'application/json' };
  if (token && !isRefreshRequest) baseHeaders['Authorization'] = `Bearer ${token}`;
  if (!isFormData && !req.headers.has('Content-Type')) baseHeaders['Content-Type'] = 'application/json';

  const authReq = req.clone({ setHeaders: baseHeaders });

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401 && !isAuthRequest) {
        if (!refreshRequest$) {
          refreshRequest$ = auth.refreshToken().pipe(
            finalize(() => refreshRequest$ = null),
            shareReplay({ bufferSize: 1, refCount: false })
          );
        }

        return refreshRequest$.pipe(
          switchMap(() => {
            const newToken = auth.getStoredToken();
            const retryReq = req.clone({
              setHeaders: { ...baseHeaders, Authorization: `Bearer ${newToken}` }
            });
            return next(retryReq);
          }),
          catchError(() => {
            auth.logoutLocal();
            toast.error('Sessão expirada', 'Faça login novamente.');
            return throwError(() => error);
          })
        );
      }

      if (error.status === 403) {
        toast.error('Acesso negado', 'Não tem permissão para esta ação.');
      }

      if (error.status === 0) {
        const isBrowserOffline = typeof navigator !== 'undefined' && navigator.onLine === false;
        if (isBrowserOffline) {
          toast.error('Sem conexão', 'Verifique a sua ligação à internet.');
        } else {
          toast.error('Servidor indisponível', 'Não foi possível contactar a API. Verifique se o backend está ligado.');
        }
      }

      if (error.status >= 500) {
        toast.error('Erro do servidor', 'Tente novamente mais tarde.');
      }

      return throwError(() => error);
    })
  );
};
