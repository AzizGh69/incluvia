"""Bad-word filter for reviews (D-10): rules and word lists, no AI and no external service.

    from app.moderation import check_comment, ensure_comment_allowed
"""

from app.moderation.checker import Refusal, Verdict, check_comment, ensure_comment_allowed

__all__ = ["Refusal", "Verdict", "check_comment", "ensure_comment_allowed"]
