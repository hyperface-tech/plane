# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Imported pytest fixtures are requested by parameter name, which F811 misreads as redefinition.
# ruff: noqa: F811

"""An issue attachment downloads by default. With ``?disposition=inline`` the previewable
types (``ATTACHMENT_PREVIEW_MIME_TYPES``) open in the browser with their Content-Type pinned,
and every other type still downloads."""

from unittest import mock
from uuid import uuid4

import pytest
from rest_framework.test import APIClient

from plane.db.models import FileAsset
from plane.tests.contract.app.test_guest_issue_subresource_scope_app import (  # noqa: F401
    _make_issue,
    project,
)

URL = "/api/assets/v2/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/attachments/{asset_id}/"


@pytest.fixture
def owner_client(create_user):
    client = APIClient()
    client.force_authenticate(user=create_user)
    return client


def _attachment(workspace, project, issue, name, mime_type):
    return FileAsset.objects.create(
        attributes={"name": name, "type": mime_type, "size": 100},
        asset=f"{workspace.id}/{uuid4().hex}-{name}",
        size=100,
        workspace=workspace,
        project=project,
        issue_id=issue.id,
        entity_type=FileAsset.EntityTypeContext.ISSUE_ATTACHMENT,
        is_uploaded=True,
    )


def _get(client, workspace, project, issue, asset, query=""):
    """The redirect response and the params it was signed with; storage is mocked."""
    url = URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue.id, asset_id=asset.id)
    with mock.patch("plane.settings.storage.boto3") as mock_boto3:
        s3_client = mock_boto3.client.return_value
        s3_client.generate_presigned_url.return_value = "https://signed.example/file"
        response = client.get(url + query)
    assert response.status_code == 302
    return response, s3_client.generate_presigned_url.call_args.kwargs["Params"]


@pytest.mark.contract
@pytest.mark.django_db
@pytest.mark.parametrize(
    "name, mime_type, query, expected_disposition, expected_type",
    [
        # Default: always a download, whatever the type.
        ("report.pdf", "application/pdf", "", "attachment", None),
        ("photo.png", "image/png", "", "attachment", None),
        # Preview: previewable types open inline with the pinned type.
        ("report.pdf", "application/pdf", "?disposition=inline", "inline", "application/pdf"),
        ("photo.png", "image/png", "?disposition=inline", "inline", "image/png"),
        ("notes.md", "text/markdown", "?disposition=inline", "inline", "text/plain; charset=utf-8"),
        ("clip.mp4", "video/mp4", "?disposition=inline", "inline", "video/mp4"),
        # Preview: anything else still downloads.
        ("logo.svg", "image/svg+xml", "?disposition=inline", "attachment", None),
        ("bundle.zip", "application/zip", "?disposition=inline", "attachment", None),
        ("deck.pptx", "application/vnd.ms-powerpoint", "?disposition=inline", "attachment", None),
    ],
)
def test_attachment_disposition(
    owner_client, workspace, project, create_user, name, mime_type, query, expected_disposition, expected_type
):
    issue = _make_issue("Issue", project, workspace, create_user)
    asset = _attachment(workspace, project, issue, name, mime_type)

    _, params = _get(owner_client, workspace, project, issue, asset, query)

    assert params["ResponseContentDisposition"].split(";")[0] == expected_disposition
    assert params.get("ResponseContentType") == expected_type
    assert name in params["ResponseContentDisposition"]


@pytest.mark.contract
@pytest.mark.django_db
@pytest.mark.parametrize("query, frameable", [("?disposition=inline", True), ("", False)])
def test_only_the_inline_redirect_may_be_framed(owner_client, workspace, project, create_user, query, frameable):
    """The work item frames PDF and text previews, so the inline redirect drops X-Frame-Options.
    The download redirect keeps Django's default DENY."""
    issue = _make_issue("Issue", project, workspace, create_user)
    asset = _attachment(workspace, project, issue, "report.pdf", "application/pdf")

    response, _ = _get(owner_client, workspace, project, issue, asset, query)

    if frameable:
        assert "X-Frame-Options" not in response
    else:
        assert response["X-Frame-Options"] == "DENY"
