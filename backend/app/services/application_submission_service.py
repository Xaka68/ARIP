from sqlalchemy.orm import Session

from app.db.models import Application


class ApplicationSubmissionService:
    """
    Service responsible for handling application submission
    by students.

    This service ONLY handles the transition:
    draft -> submitted
    """

    def submit_application(
        self,
        session: Session,
        application_id: int,
    ) -> Application:
        """
        Submit an application.

        Rules:
        - Application must exist
        - Only applications in 'draft' status can be submitted
        """

        application = session.get(Application, application_id)

        if application is None:
            raise ValueError("Application not found")

        if application.status != "draft":
            raise ValueError("Only draft applications can be submitted")

        application.status = "submitted"

        session.commit()
        session.refresh(application)

        return application
