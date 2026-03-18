# -*- coding: utf-8 -*-
"""
Daily workspace API endpoints.

Provides REST API for the daily workspace features:
- GET  /dashboard         - Dashboard overview
- GET  /logs              - List work logs
- POST /logs              - Create work log
- PUT  /logs/{id}         - Update work log
- DELETE /logs/{id}       - Delete work log
- GET  /workflows         - List workflows
- POST /workflows         - Create workflow
- PUT  /workflows/{id}    - Update workflow
- DELETE /workflows/{id}  - Delete workflow
- GET  /review            - Daily review summary
"""

import logging
from datetime import date
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from api.deps import get_database_manager
from api.v1.schemas.common import ErrorResponse, SuccessResponse
from api.v1.schemas.daily_workspace import (
    CreateWorkflowRequest,
    CreateWorkLogRequest,
    DashboardResponse,
    ReviewResponse,
    UpdateWorkflowRequest,
    UpdateWorkLogRequest,
    WorkflowItem,
    WorkflowListResponse,
    WorkLogItem,
    WorkLogListResponse,
)
from src.services.daily_workspace_service import DailyWorkspaceService
from src.storage import DatabaseManager

logger = logging.getLogger(__name__)

router = APIRouter()


def _parse_date(date_str: Optional[str]) -> Optional[date]:
    """Parse a date string (YYYY-MM-DD) or return None."""
    if not date_str:
        return None
    try:
        return date.fromisoformat(date_str)
    except ValueError:
        raise HTTPException(status_code=422, detail={
            "error": "validation_error",
            "message": f"Invalid date format: {date_str}. Expected YYYY-MM-DD",
        })


# ============ Dashboard ============

@router.get(
    "/dashboard",
    response_model=DashboardResponse,
    summary="Get daily dashboard",
    description="Get dashboard overview including today's analyses, log count, and workflow status",
)
def get_dashboard(
    target_date: Optional[str] = Query(None, description="Target date (YYYY-MM-DD), defaults to today"),
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> DashboardResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.get_dashboard(_parse_date(target_date))
        return DashboardResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get dashboard: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


# ============ Work Logs ============

@router.get(
    "/logs",
    response_model=WorkLogListResponse,
    summary="List work logs",
)
def list_logs(
    target_date: Optional[str] = Query(None, description="Filter by date (YYYY-MM-DD)"),
    category: Optional[str] = Query(None, description="Filter by category"),
    page: int = Query(1, ge=1),
    limit: int = Query(50, ge=1, le=200),
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkLogListResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.get_logs(
            target_date=_parse_date(target_date),
            category=category,
            page=page,
            limit=limit,
        )
        return WorkLogListResponse(
            total=result['total'],
            page=result['page'],
            limit=result['limit'],
            items=[WorkLogItem(**item) for item in result['items']],
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to list logs: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.post(
    "/logs",
    response_model=WorkLogItem,
    status_code=201,
    summary="Create work log",
)
def create_log(
    body: CreateWorkLogRequest,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkLogItem:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.create_log(body.model_dump())
        return WorkLogItem(**result)
    except Exception as e:
        logger.error(f"Failed to create log: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.put(
    "/logs/{log_id}",
    response_model=WorkLogItem,
    summary="Update work log",
)
def update_log(
    log_id: int,
    body: UpdateWorkLogRequest,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkLogItem:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.update_log(log_id, body.model_dump(exclude_unset=True))
        if result is None:
            raise HTTPException(status_code=404, detail={
                "error": "not_found", "message": f"Work log {log_id} not found",
            })
        return WorkLogItem(**result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update log: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.delete(
    "/logs/{log_id}",
    response_model=SuccessResponse,
    summary="Delete work log",
)
def delete_log(
    log_id: int,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> SuccessResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        deleted = service.delete_log(log_id)
        if not deleted:
            raise HTTPException(status_code=404, detail={
                "error": "not_found", "message": f"Work log {log_id} not found",
            })
        return SuccessResponse(success=True, message="Deleted")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete log: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


# ============ Workflows ============

@router.get(
    "/workflows",
    response_model=WorkflowListResponse,
    summary="List workflows",
)
def list_workflows(
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkflowListResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        items = service.get_workflows()
        return WorkflowListResponse(
            items=[WorkflowItem(**item) for item in items],
        )
    except Exception as e:
        logger.error(f"Failed to list workflows: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.post(
    "/workflows",
    response_model=WorkflowItem,
    status_code=201,
    summary="Create workflow",
)
def create_workflow(
    body: CreateWorkflowRequest,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkflowItem:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.create_workflow(body.model_dump())
        return WorkflowItem(**result)
    except Exception as e:
        logger.error(f"Failed to create workflow: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.put(
    "/workflows/{wf_id}",
    response_model=WorkflowItem,
    summary="Update workflow",
)
def update_workflow(
    wf_id: int,
    body: UpdateWorkflowRequest,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> WorkflowItem:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.update_workflow(wf_id, body.model_dump(exclude_unset=True))
        if result is None:
            raise HTTPException(status_code=404, detail={
                "error": "not_found", "message": f"Workflow {wf_id} not found",
            })
        return WorkflowItem(**result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to update workflow: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


@router.delete(
    "/workflows/{wf_id}",
    response_model=SuccessResponse,
    summary="Delete workflow",
)
def delete_workflow(
    wf_id: int,
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> SuccessResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        deleted = service.delete_workflow(wf_id)
        if not deleted:
            raise HTTPException(status_code=404, detail={
                "error": "not_found", "message": f"Workflow {wf_id} not found",
            })
        return SuccessResponse(success=True, message="Deleted")
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to delete workflow: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })


# ============ Review ============

@router.get(
    "/review",
    response_model=ReviewResponse,
    summary="Get daily review",
    description="Get daily review summary including analyses and sentiment distribution",
)
def get_review(
    target_date: Optional[str] = Query(None, description="Target date (YYYY-MM-DD), defaults to today"),
    db_manager: DatabaseManager = Depends(get_database_manager),
) -> ReviewResponse:
    try:
        service = DailyWorkspaceService(db_manager)
        result = service.get_review(_parse_date(target_date))
        return ReviewResponse(**result)
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to get review: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail={
            "error": "internal_error", "message": str(e),
        })
