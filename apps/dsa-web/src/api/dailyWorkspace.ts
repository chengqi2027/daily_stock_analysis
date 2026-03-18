import apiClient from './index';
import { toCamelCase } from './utils';

// ============ Types ============

export interface DashboardAnalysisSummary {
  id?: number;
  stockCode?: string;
  stockName?: string;
  sentimentScore?: number;
  operationAdvice?: string;
  createdAt?: string;
}

export interface DashboardData {
  date: string;
  analysisCount: number;
  analysesSummary: DashboardAnalysisSummary[];
  logCount: number;
  hasDefaultWorkflow: boolean;
  defaultWorkflowId?: number;
  defaultWorkflowName?: string;
}

export interface WorkLogItem {
  id?: number;
  logDate?: string;
  category: string;
  content: string;
  stockCode?: string;
  stockName?: string;
  tags?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface WorkLogListResponse {
  total: number;
  page: number;
  limit: number;
  items: WorkLogItem[];
}

export interface WorkflowItem {
  id?: number;
  name: string;
  description?: string;
  stockCodes: string[];
  includeMarketReview: boolean;
  reportType: string;
  isDefault: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SentimentDistribution {
  bullish: number;
  neutral: number;
  bearish: number;
}

export interface ReviewAnalysisItem {
  id?: number;
  stockCode?: string;
  stockName?: string;
  sentimentScore?: number;
  operationAdvice?: string;
  trendPrediction?: string;
  analysisSummary?: string;
  createdAt?: string;
}

export interface ReviewData {
  date: string;
  totalAnalyses: number;
  sentimentDistribution: SentimentDistribution;
  avgSentiment?: number;
  analyses: ReviewAnalysisItem[];
  logs: WorkLogItem[];
}

// ============ API ============

export const dailyWorkspaceApi = {
  // Dashboard
  getDashboard: async (targetDate?: string): Promise<DashboardData> => {
    const params: Record<string, string> = {};
    if (targetDate) params.target_date = targetDate;
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/workspace/dashboard', { params });
    return toCamelCase<DashboardData>(response.data);
  },

  // Work Logs
  getLogs: async (params?: {
    targetDate?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<WorkLogListResponse> => {
    const queryParams: Record<string, string | number> = {};
    if (params?.targetDate) queryParams.target_date = params.targetDate;
    if (params?.category) queryParams.category = params.category;
    if (params?.page) queryParams.page = params.page;
    if (params?.limit) queryParams.limit = params.limit;
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/workspace/logs', { params: queryParams });
    const data = toCamelCase<WorkLogListResponse>(response.data);
    return {
      ...data,
      items: (data.items || []).map(item => toCamelCase<WorkLogItem>(item)),
    };
  },

  createLog: async (data: {
    logDate?: string;
    category?: string;
    content: string;
    stockCode?: string;
    stockName?: string;
    tags?: string;
  }): Promise<WorkLogItem> => {
    const requestData = {
      log_date: data.logDate,
      category: data.category || 'note',
      content: data.content,
      stock_code: data.stockCode,
      stock_name: data.stockName,
      tags: data.tags,
    };
    const response = await apiClient.post<Record<string, unknown>>('/api/v1/workspace/logs', requestData);
    return toCamelCase<WorkLogItem>(response.data);
  },

  updateLog: async (id: number, data: Partial<{
    logDate: string;
    category: string;
    content: string;
    stockCode: string;
    stockName: string;
    tags: string;
  }>): Promise<WorkLogItem> => {
    const requestData: Record<string, unknown> = {};
    if (data.logDate !== undefined) requestData.log_date = data.logDate;
    if (data.category !== undefined) requestData.category = data.category;
    if (data.content !== undefined) requestData.content = data.content;
    if (data.stockCode !== undefined) requestData.stock_code = data.stockCode;
    if (data.stockName !== undefined) requestData.stock_name = data.stockName;
    if (data.tags !== undefined) requestData.tags = data.tags;
    const response = await apiClient.put<Record<string, unknown>>(`/api/v1/workspace/logs/${id}`, requestData);
    return toCamelCase<WorkLogItem>(response.data);
  },

  deleteLog: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/v1/workspace/logs/${id}`);
  },

  // Workflows
  getWorkflows: async (): Promise<WorkflowItem[]> => {
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/workspace/workflows');
    const data = toCamelCase<{ items: WorkflowItem[] }>(response.data);
    return (data.items || []).map(item => toCamelCase<WorkflowItem>(item));
  },

  createWorkflow: async (data: {
    name: string;
    description?: string;
    stockCodes?: string[];
    includeMarketReview?: boolean;
    reportType?: string;
    isDefault?: boolean;
  }): Promise<WorkflowItem> => {
    const requestData = {
      name: data.name,
      description: data.description,
      stock_codes: data.stockCodes || [],
      include_market_review: data.includeMarketReview ?? true,
      report_type: data.reportType || 'detailed',
      is_default: data.isDefault || false,
    };
    const response = await apiClient.post<Record<string, unknown>>('/api/v1/workspace/workflows', requestData);
    return toCamelCase<WorkflowItem>(response.data);
  },

  updateWorkflow: async (id: number, data: Partial<{
    name: string;
    description: string;
    stockCodes: string[];
    includeMarketReview: boolean;
    reportType: string;
    isDefault: boolean;
  }>): Promise<WorkflowItem> => {
    const requestData: Record<string, unknown> = {};
    if (data.name !== undefined) requestData.name = data.name;
    if (data.description !== undefined) requestData.description = data.description;
    if (data.stockCodes !== undefined) requestData.stock_codes = data.stockCodes;
    if (data.includeMarketReview !== undefined) requestData.include_market_review = data.includeMarketReview;
    if (data.reportType !== undefined) requestData.report_type = data.reportType;
    if (data.isDefault !== undefined) requestData.is_default = data.isDefault;
    const response = await apiClient.put<Record<string, unknown>>(`/api/v1/workspace/workflows/${id}`, requestData);
    return toCamelCase<WorkflowItem>(response.data);
  },

  deleteWorkflow: async (id: number): Promise<void> => {
    await apiClient.delete(`/api/v1/workspace/workflows/${id}`);
  },

  // Review
  getReview: async (targetDate?: string): Promise<ReviewData> => {
    const params: Record<string, string> = {};
    if (targetDate) params.target_date = targetDate;
    const response = await apiClient.get<Record<string, unknown>>('/api/v1/workspace/review', { params });
    return toCamelCase<ReviewData>(response.data);
  },
};
