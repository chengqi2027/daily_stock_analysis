# -*- coding: utf-8 -*-
"""Pydantic schemas for the daily workspace API."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


# ============ Dashboard ============

class DashboardAnalysisSummary(BaseModel):
    id: Optional[int] = None
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    sentiment_score: Optional[int] = None
    operation_advice: Optional[str] = None
    created_at: Optional[str] = None


class DashboardResponse(BaseModel):
    date: str
    analysis_count: int = 0
    analyses_summary: List[DashboardAnalysisSummary] = []
    log_count: int = 0
    has_default_workflow: bool = False
    default_workflow_id: Optional[int] = None
    default_workflow_name: Optional[str] = None


# ============ Work Logs ============

class WorkLogItem(BaseModel):
    id: Optional[int] = None
    log_date: Optional[str] = None
    category: str = 'note'
    content: str
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    tags: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class WorkLogListResponse(BaseModel):
    total: int = 0
    page: int = 1
    limit: int = 50
    items: List[WorkLogItem] = []


class CreateWorkLogRequest(BaseModel):
    log_date: Optional[str] = Field(None, description="Log date (YYYY-MM-DD), defaults to today")
    category: str = Field('note', description="Category: note/trade/observation/plan")
    content: str = Field(..., description="Log content")
    stock_code: Optional[str] = Field(None, description="Related stock code")
    stock_name: Optional[str] = Field(None, description="Related stock name")
    tags: Optional[str] = Field(None, description="Comma-separated tags")


class UpdateWorkLogRequest(BaseModel):
    log_date: Optional[str] = None
    category: Optional[str] = None
    content: Optional[str] = None
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    tags: Optional[str] = None


# ============ Workflows ============

class WorkflowItem(BaseModel):
    id: Optional[int] = None
    name: str
    description: Optional[str] = None
    stock_codes: List[str] = []
    include_market_review: bool = True
    report_type: str = 'detailed'
    is_default: bool = False
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class WorkflowListResponse(BaseModel):
    items: List[WorkflowItem] = []


class CreateWorkflowRequest(BaseModel):
    name: str = Field(..., description="Workflow name")
    description: Optional[str] = Field(None, description="Workflow description")
    stock_codes: List[str] = Field(default_factory=list, description="List of stock codes")
    include_market_review: bool = Field(True, description="Include market review")
    report_type: str = Field('detailed', description="Report type: detailed/simple")
    is_default: bool = Field(False, description="Set as default workflow")


class UpdateWorkflowRequest(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    stock_codes: Optional[List[str]] = None
    include_market_review: Optional[bool] = None
    report_type: Optional[str] = None
    is_default: Optional[bool] = None


# ============ Review ============

class SentimentDistribution(BaseModel):
    bullish: int = 0
    neutral: int = 0
    bearish: int = 0


class ReviewAnalysisItem(BaseModel):
    id: Optional[int] = None
    stock_code: Optional[str] = None
    stock_name: Optional[str] = None
    sentiment_score: Optional[int] = None
    operation_advice: Optional[str] = None
    trend_prediction: Optional[str] = None
    analysis_summary: Optional[str] = None
    created_at: Optional[str] = None


class ReviewResponse(BaseModel):
    date: str
    total_analyses: int = 0
    sentiment_distribution: SentimentDistribution = SentimentDistribution()
    avg_sentiment: Optional[float] = None
    analyses: List[ReviewAnalysisItem] = []
    logs: List[WorkLogItem] = []
