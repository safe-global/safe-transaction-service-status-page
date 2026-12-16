import { useEffect, useState } from "react";
import PollingManager from "src/utils/pollingManager";

type apiCallParam<T> = (signal: AbortSignal) => Promise<T>;

type useApiHookReturnValue<T> = {
  isLoading: boolean;
  data?: T;
};

type ApiResponse<T> = {
  apiCall: apiCallParam<T>;
  data?: T;
};

function useApi<T>(
  apiCall: apiCallParam<T>,
  pollingTime?: number,
): useApiHookReturnValue<T> {
  const [latestApiResponse, setLatestApiResponse] = useState<ApiResponse<T>>();

  useEffect(() => {
    // Aborted calls and removed PollingManager tasks still settle after cleanup;
    // their result must not overwrite the response of the current apiCall
    let isEffectActive = true;

    const onSuccess = (data: T) => {
      if (isEffectActive) {
        setLatestApiResponse({ apiCall, data });
      }
    };

    const onError = (error: unknown) => {
      if (isEffectActive) {
        console.warn("API call failed:", error);
        setLatestApiResponse({ apiCall, data: undefined });
      }
    };

    if (pollingTime) {
      // Use polling manager for rate-limited polling
      const taskId = `api-task-${Date.now()}-${Math.random()}`;
      PollingManager.addTask(taskId, apiCall, onSuccess, onError, pollingTime);

      return () => {
        isEffectActive = false;
        PollingManager.removeTask(taskId);
      };
    }

    // For non-polling requests, execute immediately
    const abortController = new AbortController();
    apiCall(abortController.signal).then(onSuccess).catch(onError);

    return () => {
      isEffectActive = false;
      abortController.abort();
    };
  }, [apiCall, pollingTime]);

  // Polling keeps showing the last data while a new apiCall loads
  const isLoading =
    !latestApiResponse ||
    (!pollingTime && latestApiResponse.apiCall !== apiCall);

  return {
    isLoading,
    data: latestApiResponse?.data,
  };
}

export default useApi;
