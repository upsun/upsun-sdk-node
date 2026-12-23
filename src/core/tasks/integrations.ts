import { IntegrationActivityApi, ThirdPartyIntegrationsApi } from '../../api/index.js';
import {
  AcceptedResponse,
  Activity,
  Integration,
  IntegrationCollection,
  IntegrationCreateCreateInput,
  IntegrationPatch,
} from '../../model/index.js';
import { UpsunClient } from '../../upsun.js';
import { IntegrationCreateData, IntegrationPatchData, IntegrationType } from '../model.js';
import { TaskBase } from './task_base.js';

export class IntegrationsTask extends TaskBase {
  constructor(
    protected readonly client: UpsunClient,
    private thirdPartyIntegrationsApi: ThirdPartyIntegrationsApi,
    private integrationActivityApi: IntegrationActivityApi,
  ) {
    super(client);
  }

  /**
   * Create a third-party integration for a project. This method allows you to create a new integration for a project by
   * specifying the type of integration and the necessary parameters for that integration.
   * @param projectId - The ID of the project to create the integration for.
   * @param type - The type of integration to create. This should be a valid integration type supported by the API.
   * @param params - An object containing the necessary parameters for the integration. The specific parameters required
   * will depend on the type of integration being created, and may include details such as authentication credentials,
   * configuration options, and other relevant information.
   * @return An AcceptedResponse indicating that the integration creation request has been accepted. The client should
   * check the status of the integration through the integration details to confirm whether it was created successfully
   * or if there were any issues.
   * @throws An error if the project ID is invalid, if the integration type is not specified, or if there is an issue
   * with the API request.
   */
  async createIntegration<T extends IntegrationType>(
    projectId: string,
    type: T,
    params: IntegrationCreateData<T>,
  ): Promise<AcceptedResponse> {
    TaskBase.checkProjectId(projectId);

    if (!type) {
      throw new Error('Integration type is required');
    }

    return await this.thirdPartyIntegrationsApi.createProjectsIntegrations({
      projectId,
      // TypeScript cannot narrow a spread over the generic T to the matching union member.
      integrationCreateCreateInput: { type, ...params } as IntegrationCreateCreateInput,
    });
  }

  /**
   * Delete a third-party integration from a project. This method allows you to delete an existing integration from a
   * project.
   * @param projectId - The ID of the project to delete the integration from.
   * @param integrationId - The ID of the integration to delete. This should be a valid identifier for an integration
   * that is associated with the specified project.
   * @return An AcceptedResponse indicating that the integration deletion request has been accepted. The client should
   * check the status of the integration through the integration details to confirm whether it was deleted successfully
   * or if there were any issues.
   * @throws An error if the project ID or integration ID is invalid, or if there is an issue with the API request.
   */
  async deleteIntegration(projectId: string, integrationId: string): Promise<AcceptedResponse> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);

    return await this.thirdPartyIntegrationsApi.deleteProjectsIntegrations({
      projectId,
      integrationId,
    });
  }

  /**
   * List all third-party integrations for a project. This method retrieves a list of all integrations that are
   * associated with the specified project.
   * @param projectId - The ID of the project to list integrations for.
   * @return A list of integrations that are associated with the specified project, including details such as the
   * integration type, configuration, and other relevant metadata.
   * @throws An error if the project ID is invalid, or if there is an issue with the API request.
   */
  async listIntegrations(projectId: string): Promise<IntegrationCollection> {
    TaskBase.checkProjectId(projectId);

    return await this.thirdPartyIntegrationsApi.listProjectsIntegrations({ projectId });
  }

  /**
   * Get the details of a specific third-party integration for a project. This method retrieves the details of a
   * specific integration that is associated with the specified project.
   * @param projectId - The ID of the project to get the integration details for.
   * @param integrationId - The ID of the integration to retrieve details for. This should be a valid identifier for an
   * integration that is associated with the specified project.
   * @return The details of the specified integration, including information such as the integration type,
   * configuration, and other relevant metadata.
   * @throws An error if the project ID or integration ID is invalid, or if there is an issue with the API request.
   */
  async getIntegration(projectId: string, integrationId: string): Promise<Integration> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);

    return await this.thirdPartyIntegrationsApi.getProjectsIntegrations({
      projectId,
      integrationId,
    });
  }

  /**
   * Update an existing third-party integration for a project. This method allows you to update the configuration of an
   * existing integration for a project by specifying the new parameters for that integration.
   * @param projectId - The ID of the project to update the integration for.
   * @param integrationId - The ID of the integration to update. This should be a valid identifier for an integration
   * that is associated with the specified project.
   * @param type - The type of integration to update. This should be a valid integration type supported by the API.
   * @param params - An object containing the new parameters for the integration. The specific parameters required will
   * depend on the type of integration being updated, and may include details such as authentication credentials,
   * configuration options, and other relevant information.
   * @return An AcceptedResponse indicating that the integration update request has been accepted. The client should
   * check the status of the integration through the integration details to confirm whether it was updated successfully
   * or if there were any issues.
   * @throws An error if the project ID or integration ID is invalid, if the integration type is not specified, or if
   * there is an issue with the API request.
   */
  async updateIntegration<T extends IntegrationType>(
    projectId: string,
    integrationId: string,
    type: T,
    params: IntegrationPatchData<T>,
  ): Promise<AcceptedResponse> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);

    if (!type) {
      throw new Error('Integration type is required');
    }

    return await this.thirdPartyIntegrationsApi.updateProjectsIntegrations({
      projectId,
      integrationId,
      // TypeScript cannot narrow a spread over the generic T to the matching union member.
      integrationPatch: { type, ...params } as IntegrationPatch,
    });
  }

  /**
   * List the activities of an integration.
   * @param projectId - The ID of the project that contains the integration.
   * @param integrationId - The ID of the integration to list activities for.
   * @return A list of the activities of the specified integration.
   * @throws An error if the project ID or integration ID is invalid, or if there is an issue with the API request.
   */
  async listActivities(projectId: string, integrationId: string): Promise<Activity[]> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);

    return await this.integrationActivityApi.listProjectsIntegrationsActivities({
      projectId,
      integrationId,
    });
  }

  /**
   * Get the details of an activity of an integration.
   * @param projectId - The ID of the project that contains the integration.
   * @param integrationId - The ID of the integration that the activity belongs to.
   * @param activityId - The ID of the activity to retrieve.
   * @return The details of the specified activity.
   * @throws An error if the project ID, integration ID, or activity ID is invalid, or if there is an issue with the
   * API request.
   */
  async getActivity(
    projectId: string,
    integrationId: string,
    activityId: string,
  ): Promise<Activity> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);
    TaskBase.checkActivityId(activityId);

    return await this.integrationActivityApi.getProjectsIntegrationsActivities({
      projectId,
      integrationId,
      activityId,
    });
  }

  /**
   * Cancel an activity of an integration. Some activities cannot be cancelled.
   * @param projectId - The ID of the project that contains the integration.
   * @param integrationId - The ID of the integration that the activity belongs to.
   * @param activityId - The ID of the activity to cancel.
   * @return An AcceptedResponse indicating that the cancellation request has been accepted. The client should check
   * the details of the activity to confirm whether it was cancelled.
   * @throws An error if the project ID, integration ID, or activity ID is invalid, or if there is an issue with the
   * API request.
   */
  async cancelActivity(
    projectId: string,
    integrationId: string,
    activityId: string,
  ): Promise<AcceptedResponse> {
    TaskBase.checkProjectId(projectId);
    TaskBase.checkIntegrationId(integrationId);
    TaskBase.checkActivityId(activityId);

    return await this.integrationActivityApi.actionProjectsIntegrationsActivitiesCancel({
      projectId,
      integrationId,
      activityId,
    });
  }
}
