# -*- coding: utf-8 -*-
"""
Daily workspace service layer.

Provides business logic for the daily workspace features:
- Dashboard: today's overview and quick stats
- Work logs: CRUD for daily notes/trades/observations
- Workflows: manage and run automated daily routines
- Review: daily summary of analysis results
"""

import json
import logging
from datetime import date, datetime, timedelta
from typing import Any, Dict, List, Optional

from sqlalchemy import and_, desc, func
from sqlalchemy.orm import Session

from src.storage import (
    AnalysisHistory,
    DailyWorkLog,
    DailyWorkflow,
    DatabaseManager,
)

logger = logging.getLogger(__name__)


class DailyWorkspaceService:
    """Service for daily workspace operations."""

    def __init__(self, db_manager: DatabaseManager):
        self._db = db_manager

    # ================================================================
    # Dashboard
    # ================================================================

    def get_dashboard(self, target_date: Optional[date] = None) -> Dict[str, Any]:
        """Get dashboard overview for a given date."""
        target_date = target_date or date.today()
        session = self._db.get_session()
        try:
            # Count today's analyses
            today_start = datetime.combine(target_date, datetime.min.time())
            today_end = datetime.combine(target_date, datetime.max.time())

            analysis_count = (
                session.query(func.count(AnalysisHistory.id))
                .filter(
                    and_(
                        AnalysisHistory.created_at >= today_start,
                        AnalysisHistory.created_at <= today_end,
                    )
                )
                .scalar()
                or 0
            )

            # Get today's analyses summary
            today_analyses = (
                session.query(AnalysisHistory)
                .filter(
                    and_(
                        AnalysisHistory.created_at >= today_start,
                        AnalysisHistory.created_at <= today_end,
                    )
                )
                .order_by(desc(AnalysisHistory.created_at))
                .limit(20)
                .all()
            )

            analyses_summary = []
            for a in today_analyses:
                analyses_summary.append({
                    'id': a.id,
                    'stock_code': a.code,
                    'stock_name': a.name,
                    'sentiment_score': a.sentiment_score,
                    'operation_advice': a.operation_advice,
                    'created_at': a.created_at.isoformat() if a.created_at else None,
                })

            # Count today's work logs
            log_count = (
                session.query(func.count(DailyWorkLog.id))
                .filter(DailyWorkLog.log_date == target_date)
                .scalar()
                or 0
            )

            # Get default workflow
            default_workflow = (
                session.query(DailyWorkflow)
                .filter(DailyWorkflow.is_default.is_(True))
                .first()
            )

            return {
                'date': target_date.isoformat(),
                'analysis_count': analysis_count,
                'analyses_summary': analyses_summary,
                'log_count': log_count,
                'has_default_workflow': default_workflow is not None,
                'default_workflow_id': default_workflow.id if default_workflow else None,
                'default_workflow_name': default_workflow.name if default_workflow else None,
            }
        finally:
            session.close()

    # ================================================================
    # Work Logs
    # ================================================================

    def get_logs(
        self,
        target_date: Optional[date] = None,
        category: Optional[str] = None,
        page: int = 1,
        limit: int = 50,
    ) -> Dict[str, Any]:
        """Get work logs with optional filters."""
        session = self._db.get_session()
        try:
            query = session.query(DailyWorkLog)
            if target_date:
                query = query.filter(DailyWorkLog.log_date == target_date)
            if category:
                query = query.filter(DailyWorkLog.category == category)

            total = query.count()
            items = (
                query.order_by(desc(DailyWorkLog.created_at))
                .offset((page - 1) * limit)
                .limit(limit)
                .all()
            )

            return {
                'total': total,
                'page': page,
                'limit': limit,
                'items': [item.to_dict() for item in items],
            }
        finally:
            session.close()

    def create_log(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new work log entry."""
        session = self._db.get_session()
        try:
            log_date = data.get('log_date')
            if isinstance(log_date, str):
                log_date = date.fromisoformat(log_date)

            log = DailyWorkLog(
                log_date=log_date or date.today(),
                category=data.get('category', 'note'),
                content=data['content'],
                stock_code=data.get('stock_code'),
                stock_name=data.get('stock_name'),
                tags=data.get('tags'),
            )
            session.add(log)
            session.commit()
            session.refresh(log)
            return log.to_dict()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def update_log(self, log_id: int, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update an existing work log entry."""
        session = self._db.get_session()
        try:
            log = session.query(DailyWorkLog).get(log_id)
            if log is None:
                return None

            if 'content' in data:
                log.content = data['content']
            if 'category' in data:
                log.category = data['category']
            if 'stock_code' in data:
                log.stock_code = data['stock_code']
            if 'stock_name' in data:
                log.stock_name = data['stock_name']
            if 'tags' in data:
                log.tags = data['tags']
            if 'log_date' in data:
                log_date = data['log_date']
                if isinstance(log_date, str):
                    log_date = date.fromisoformat(log_date)
                log.log_date = log_date

            session.commit()
            session.refresh(log)
            return log.to_dict()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def delete_log(self, log_id: int) -> bool:
        """Delete a work log entry. Returns True if deleted."""
        session = self._db.get_session()
        try:
            log = session.query(DailyWorkLog).get(log_id)
            if log is None:
                return False
            session.delete(log)
            session.commit()
            return True
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    # ================================================================
    # Workflows
    # ================================================================

    def get_workflows(self) -> List[Dict[str, Any]]:
        """Get all saved workflows."""
        session = self._db.get_session()
        try:
            workflows = (
                session.query(DailyWorkflow)
                .order_by(desc(DailyWorkflow.is_default), desc(DailyWorkflow.updated_at))
                .all()
            )
            return [w.to_dict() for w in workflows]
        finally:
            session.close()

    def create_workflow(self, data: Dict[str, Any]) -> Dict[str, Any]:
        """Create a new workflow template."""
        session = self._db.get_session()
        try:
            stock_codes = data.get('stock_codes', [])
            if isinstance(stock_codes, list):
                stock_codes = json.dumps(stock_codes)

            # If setting as default, clear other defaults
            if data.get('is_default'):
                session.query(DailyWorkflow).filter(
                    DailyWorkflow.is_default.is_(True)
                ).update({'is_default': False})

            wf = DailyWorkflow(
                name=data['name'],
                description=data.get('description'),
                stock_codes=stock_codes,
                include_market_review=data.get('include_market_review', True),
                report_type=data.get('report_type', 'detailed'),
                is_default=data.get('is_default', False),
            )
            session.add(wf)
            session.commit()
            session.refresh(wf)
            return wf.to_dict()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def update_workflow(self, wf_id: int, data: Dict[str, Any]) -> Optional[Dict[str, Any]]:
        """Update an existing workflow."""
        session = self._db.get_session()
        try:
            wf = session.query(DailyWorkflow).get(wf_id)
            if wf is None:
                return None

            if 'name' in data:
                wf.name = data['name']
            if 'description' in data:
                wf.description = data['description']
            if 'stock_codes' in data:
                codes = data['stock_codes']
                wf.stock_codes = json.dumps(codes) if isinstance(codes, list) else codes
            if 'include_market_review' in data:
                wf.include_market_review = data['include_market_review']
            if 'report_type' in data:
                wf.report_type = data['report_type']
            if 'is_default' in data:
                if data['is_default']:
                    session.query(DailyWorkflow).filter(
                        and_(DailyWorkflow.is_default.is_(True), DailyWorkflow.id != wf_id)
                    ).update({'is_default': False})
                wf.is_default = data['is_default']

            session.commit()
            session.refresh(wf)
            return wf.to_dict()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    def delete_workflow(self, wf_id: int) -> bool:
        """Delete a workflow. Returns True if deleted."""
        session = self._db.get_session()
        try:
            wf = session.query(DailyWorkflow).get(wf_id)
            if wf is None:
                return False
            session.delete(wf)
            session.commit()
            return True
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()

    # ================================================================
    # Review
    # ================================================================

    def get_review(self, target_date: Optional[date] = None) -> Dict[str, Any]:
        """Get daily review summary for a given date."""
        target_date = target_date or date.today()
        session = self._db.get_session()
        try:
            today_start = datetime.combine(target_date, datetime.min.time())
            today_end = datetime.combine(target_date, datetime.max.time())

            # All analyses for the day
            analyses = (
                session.query(AnalysisHistory)
                .filter(
                    and_(
                        AnalysisHistory.created_at >= today_start,
                        AnalysisHistory.created_at <= today_end,
                    )
                )
                .order_by(desc(AnalysisHistory.created_at))
                .all()
            )

            # Sentiment distribution
            bullish = sum(1 for a in analyses if a.sentiment_score and a.sentiment_score >= 70)
            bearish = sum(1 for a in analyses if a.sentiment_score and a.sentiment_score <= 30)
            neutral = len(analyses) - bullish - bearish

            avg_sentiment = None
            if analyses:
                scores = [a.sentiment_score for a in analyses if a.sentiment_score is not None]
                if scores:
                    avg_sentiment = round(sum(scores) / len(scores), 1)

            # Work logs for the day
            logs = (
                session.query(DailyWorkLog)
                .filter(DailyWorkLog.log_date == target_date)
                .order_by(desc(DailyWorkLog.created_at))
                .all()
            )

            # Build analysis details
            analysis_items = []
            for a in analyses:
                analysis_items.append({
                    'id': a.id,
                    'stock_code': a.code,
                    'stock_name': a.name,
                    'sentiment_score': a.sentiment_score,
                    'operation_advice': a.operation_advice,
                    'trend_prediction': a.trend_prediction,
                    'analysis_summary': a.analysis_summary,
                    'created_at': a.created_at.isoformat() if a.created_at else None,
                })

            return {
                'date': target_date.isoformat(),
                'total_analyses': len(analyses),
                'sentiment_distribution': {
                    'bullish': bullish,
                    'neutral': neutral,
                    'bearish': bearish,
                },
                'avg_sentiment': avg_sentiment,
                'analyses': analysis_items,
                'logs': [log.to_dict() for log in logs],
            }
        finally:
            session.close()
