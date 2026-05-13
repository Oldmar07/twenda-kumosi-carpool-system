import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { LoadingService } from '../services/loading.service';

export const loadingInterceptor: HttpInterceptorFn = (req, next) => {
  const loading = inject(LoadingService);

  // Skip loading indicator for some endpoints
  const skipUrls = ['/auth/refresh', '/notifications'];
  const shouldSkip = skipUrls.some(url => req.url.includes(url));

  if (!shouldSkip) loading.show();

  return next(req).pipe(
    finalize(() => { if (!shouldSkip) loading.hide(); })
  );
};
