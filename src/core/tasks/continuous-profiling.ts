import { ContinuousProfilingApi, GetApplicationMergeOutEnum } from '../../api/index.js';
import {
  GetApplicationFilter200Response,
  GetApplicationMerge200ResponseFromJSON,
  GetApplicationTimeline200Response,
  ListApplications200Response,
} from '../../model/index.js';
import { UpsunClient } from '../../upsun.js';
import {
  ContinuousProfilingFiltersParams,
  ContinuousProfilingListApplicationsParams,
  ContinuousProfilingMergeParams,
  ContinuousProfilingMergeResult,
  ContinuousProfilingTimelineParams,
} from '../model.js';
import { TaskBase } from './task_base.js';

export class ContinuousProfilingTask extends TaskBase {
  constructor(
    protected readonly client: UpsunClient,
    private continuousProfilingApi = new ContinuousProfilingApi(client.apiConfig),
  ) {
    super(client);
  }

  /**
   * List the applications that send continuous profiling data in an environment.
   * Pass a key of `applications` as the `app` argument of `timeline`, `filters` and `merge`.
   * @param projectId - The ID of the project.
   * @param environmentId - The ID of the environment.
   * @param params - (Optional) The time range (`from` and `to`).
   * @return The applications and their profile types.
   * @throws An error if an ID is empty, or if the API request fails.
   */
  async listApplications(
    projectId: string,
    environmentId: string,
    params?: ContinuousProfilingListApplicationsParams,
  ): Promise<ListApplications200Response> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkEnvironmentId(environmentId);

    return await this.continuousProfilingApi.listApplications({
      ...params,
      projectId,
      envId: environmentId,
    });
  }

  /**
   * Get the continuous profiling timeline of an application.
   * @param projectId - The ID of the project.
   * @param environmentId - The ID of the environment.
   * @param app - The application name, from `listApplications`.
   * @param params - (Optional) The time range, the profile type and the filters.
   * @return The timeline.
   * @throws An error if an ID is empty, or if the API request fails.
   */
  async timeline(
    projectId: string,
    environmentId: string,
    app: string,
    params?: ContinuousProfilingTimelineParams,
  ): Promise<GetApplicationTimeline200Response> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkEnvironmentId(environmentId);
    TaskBase.checkApplicationId(app);

    return await this.continuousProfilingApi.getApplicationTimeline({
      ...params,
      projectId,
      envId: environmentId,
      app,
    });
  }

  /**
   * Get the filter values available for the continuous profiling data of an application.
   * @param projectId - The ID of the project.
   * @param environmentId - The ID of the environment.
   * @param app - The application name, from `listApplications`.
   * @param params - (Optional) The time range, the profile type and the filters.
   * @return The filter fields and their values.
   * @throws An error if an ID is empty, or if the API request fails.
   */
  async filters(
    projectId: string,
    environmentId: string,
    app: string,
    params?: ContinuousProfilingFiltersParams,
  ): Promise<GetApplicationFilter200Response> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkEnvironmentId(environmentId);
    TaskBase.checkApplicationId(app);

    return await this.continuousProfilingApi.getApplicationFilter({
      ...params,
      projectId,
      envId: environmentId,
      app,
    });
  }

  /**
   * Merge the continuous profiling data of an application into one profile.
   * @param projectId - The ID of the project.
   * @param environmentId - The ID of the environment.
   * @param app - The application name, from `listApplications`.
   * @param params - (Optional) The output format (`out`, default `flamebearerv2`), the time range, the profile
   * type and the filters.
   * @return The merged profile; `format` is the requested output format.
   * @throws An error if an ID is empty, if `out` is not a supported format, if the API request fails, or a
   * `SyntaxError` if the `flamebearerv2` body is not valid JSON.
   */
  async merge(
    projectId: string,
    environmentId: string,
    app: string,
    params?: ContinuousProfilingMergeParams,
  ): Promise<ContinuousProfilingMergeResult> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkEnvironmentId(environmentId);
    TaskBase.checkApplicationId(app);

    const out = params?.out ?? 'flamebearerv2';
    // Untyped callers can pass any string as `out`.
    if (!Object.values(GetApplicationMergeOutEnum).includes(out)) {
      throw new Error(`Unsupported output format: ${out}`);
    }
    const blob = await this.continuousProfilingApi.getApplicationMerge({
      ...params,
      out,
      projectId,
      envId: environmentId,
      app,
    });

    switch (out) {
      case 'pprof':
        return { format: out, data: new Uint8Array(await blob.arrayBuffer()) };
      case 'dot':
        return { format: out, data: await blob.text() };
      case 'flamebearerv2':
        return {
          format: out,
          data: GetApplicationMerge200ResponseFromJSON(JSON.parse(await blob.text())),
        };
    }
  }
}
