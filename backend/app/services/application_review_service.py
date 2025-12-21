from sqlalchemy.orm import Session

from app.db.models import Application


class ApplicationReviewService:
    """
    Service responsible for application review after submission.

    Handles:
    - Administrator first review
    - Forwarding to professor
    - Professor final decision
    - Rejection at different stages

    Communication (requests for more information) is assumed
    to be handled via review notes/messages, not by status changes.
    """

    # ---------- ADMIN ACTIONS ----------

    def admin_reject(
        self,
        session: Session,
        application_id: int,
        reason: str | None = None,
    ) -> Application:
        """
        Administrator rejects an application directly
        (e.g. completely invalid submission).
        """
        application = self._get_application(session, application_id)

        if application.status != "submitted":
            raise ValueError("Only submitted applications can be rejected by admin")

        application.status = "rejected"
        session.commit()
        session.refresh(application)

        return application

    def admin_forward_to_professor(
        self,
        session: Session,
        application_id: int,
    ) -> Application:
        """
        Administrator forwards application to professor
        for academic review.
        """
        application = self._get_application(session, application_id)

        if application.status != "submitted":
            raise ValueError("Only submitted applications can be forwarded")

        application.status = "under_review"
        session.commit()
        session.refresh(application)

        return application

    # ---------- PROFESSOR ACTIONS ----------

    def professor_accept(
        self,
        session: Session,
        application_id: int,
    ) -> Application:
        """
        Professor accepts the application.
        Final academic decision.
        """
        application = self._get_application(session, application_id)

        if application.status != "under_review":
            raise ValueError("Only applications under review can be accepted")

        application.status = "accepted"
        session.commit()
        session.refresh(application)

        return application

    def professor_reject(
        self,
        session: Session,
        application_id: int,
    ) -> Application:
        """
        Professor rejects the application.
        Final academic decision.
        """
        application = self._get_application(session, application_id)

        if application.status != "under_review":
            raise ValueError("Only applications under review can be rejected")

        application.status = "rejected"
        session.commit()
        session.refresh(application)

        return application

    # ---------- INTERNAL HELPERS ----------

    def _get_application(
        self,
        session: Session,
        application_id: int,
    ) -> Application:
        application = session.get(Application, application_id)

        if application is None:
            raise ValueError("Application not found")

        return application
