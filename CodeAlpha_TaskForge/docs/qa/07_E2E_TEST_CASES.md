# Execution ledger

Cases inherit the named suite’s setup from [the plan](06_TEST_PLAN.md). Use QA_ONLY with the suite name and npm run qa against the built client. Each row is a single test in execution order. IDs are local to this report. Data and operations are in tests/qa/<suite>.js and the [HTTP matrix](08_API_TEST_REPORT.md). JSON evidence is qa-artifacts/reports/release.json under results by ID. The corresponding HTML is in the same directory. Durations are wall-clock milliseconds. API expectations use the status contract, ID and role fixtures, not live credentials.

|Case|Primary requirement|Scenario and action|Expected|Observed|ms|Status|
|---|---|---|---|---|---|---|
|api-001|FR-002|GET /health valid|200|200|4|PASS|
|api-002|FR-001|POST /auth/register valid|201|201|284|PASS|
|api-003|FR-001|POST /auth/register case duplicate|409|409|259|PASS|
|api-004|FR-001|POST /auth/register short|400|400|7|PASS|
|api-005|FR-003|POST /auth/register role not in schema|400|400|13|PASS|
|api-006|FR-001|POST /auth/login wrong password|401|401|267|PASS|
|api-007|FR-001|POST /auth/login unknown account|401|401|18|PASS|
|api-008|FR-001|POST /auth/login valid|200|200|276|PASS|
|api-009|FR-001|GET /auth/me valid|200|200|8|PASS|
|api-010|FR-001|PATCH /auth/me valid|200|200|20|PASS|
|api-011|FR-001|POST /auth/register malformed|400|400|7|PASS|
|api-012|FR-001|POST /auth/login malformed|400|400|14|PASS|
|api-013|FR-001|POST /auth/logout guest|401|401|17|PASS|
|api-014|FR-001|POST /auth/logout invalid|401|401|4|PASS|
|api-015|FR-001|POST /auth/logout expired session|401|401|12|PASS|
|api-016|FR-001|POST /auth/logout malformed|400|400|14|PASS|
|api-017|FR-001|GET /auth/me guest|401|401|17|PASS|
|api-018|FR-001|GET /auth/me invalid|401|401|14|PASS|
|api-019|FR-001|GET /auth/me expired session|401|401|20|PASS|
|api-020|FR-001|PATCH /auth/me guest|401|401|12|PASS|
|api-021|FR-001|PATCH /auth/me invalid|401|401|15|PASS|
|api-022|FR-001|PATCH /auth/me expired session|401|401|5|PASS|
|api-023|FR-001|PATCH /auth/me malformed|400|400|9|PASS|
|api-024|FR-010|GET /dashboard guest|401|401|16|PASS|
|api-025|FR-010|GET /dashboard invalid|401|401|15|PASS|
|api-026|FR-001|GET /dashboard expired session|401|401|19|PASS|
|api-027|FR-002|GET /projects guest|401|401|12|PASS|
|api-028|FR-002|GET /projects invalid|401|401|14|PASS|
|api-029|FR-001|GET /projects expired session|401|401|19|PASS|
|api-030|FR-002|POST /projects guest|401|401|13|PASS|
|api-031|FR-002|POST /projects invalid|401|401|15|PASS|
|api-032|FR-001|POST /projects expired session|401|401|6|PASS|
|api-033|FR-002|POST /projects malformed|400|400|10|PASS|
|api-034|FR-002|GET /projects/:p guest|401|401|15|PASS|
|api-035|FR-002|GET /projects/:p invalid|401|401|16|PASS|
|api-036|FR-001|GET /projects/:p expired session|401|401|5|PASS|
|api-037|FR-002|PATCH /projects/:p guest|401|401|10|PASS|
|api-038|FR-002|PATCH /projects/:p invalid|401|401|15|PASS|
|api-039|FR-001|PATCH /projects/:p expired session|401|401|19|PASS|
|api-040|FR-002|PATCH /projects/:p malformed|400|400|13|PASS|
|api-041|FR-002|DELETE /projects/:p guest|401|401|19|PASS|
|api-042|FR-002|DELETE /projects/:p invalid|401|401|3|PASS|
|api-043|FR-001|DELETE /projects/:p expired session|401|401|5|PASS|
|api-044|FR-002|DELETE /projects/:p malformed|400|400|4|PASS|
|api-045|FR-010|GET /projects/:p/dashboard guest|401|401|2|PASS|
|api-046|FR-010|GET /projects/:p/dashboard invalid|401|401|2|PASS|
|api-047|FR-001|GET /projects/:p/dashboard expired session|401|401|3|PASS|
|api-048|FR-011|GET /projects/:p/activity guest|401|401|2|PASS|
|api-049|FR-011|GET /projects/:p/activity invalid|401|401|2|PASS|
|api-050|FR-001|GET /projects/:p/activity expired session|401|401|5|PASS|
|api-051|FR-005|GET /projects/:p/tasks guest|401|401|3|PASS|
|api-052|FR-005|GET /projects/:p/tasks invalid|401|401|2|PASS|
|api-053|FR-001|GET /projects/:p/tasks expired session|401|401|3|PASS|
|api-054|FR-003|GET /projects/:p/members guest|401|401|2|PASS|
|api-055|FR-003|GET /projects/:p/members invalid|401|401|2|PASS|
|api-056|FR-003|GET /projects/:p/members expired session|401|401|3|PASS|
|api-057|FR-003|POST /projects/:p/invitations guest|401|401|2|PASS|
|api-058|FR-003|POST /projects/:p/invitations invalid|401|401|2|PASS|
|api-059|FR-003|POST /projects/:p/invitations expired session|401|401|3|PASS|
|api-060|FR-003|POST /projects/:p/invitations malformed|400|400|2|PASS|
|api-061|FR-003|GET /invitations/me guest|401|401|1|PASS|
|api-062|FR-003|GET /invitations/me invalid|401|401|1|PASS|
|api-063|FR-003|GET /invitations/me expired session|401|401|3|PASS|
|api-064|FR-003|POST /invitations/:i/accept guest|401|401|3|PASS|
|api-065|FR-003|POST /invitations/:i/accept invalid|401|401|2|PASS|
|api-066|FR-003|POST /invitations/:i/accept expired session|401|401|3|PASS|
|api-067|FR-003|POST /invitations/:i/accept malformed|400|400|2|PASS|
|api-068|FR-003|POST /invitations/:i/revoke guest|401|401|1|PASS|
|api-069|FR-003|POST /invitations/:i/revoke invalid|401|401|1|PASS|
|api-070|FR-003|POST /invitations/:i/revoke expired session|401|401|3|PASS|
|api-071|FR-003|POST /invitations/:i/revoke malformed|400|400|3|PASS|
|api-072|FR-003|PATCH /projects/:p/members/:u guest|401|401|2|PASS|
|api-073|FR-003|PATCH /projects/:p/members/:u invalid|401|401|2|PASS|
|api-074|FR-003|PATCH /projects/:p/members/:u expired session|401|401|3|PASS|
|api-075|FR-003|PATCH /projects/:p/members/:u malformed|400|400|2|PASS|
|api-076|FR-003|DELETE /projects/:p/members/:u guest|401|401|2|PASS|
|api-077|FR-003|DELETE /projects/:p/members/:u invalid|401|401|2|PASS|
|api-078|FR-003|DELETE /projects/:p/members/:u expired session|401|401|3|PASS|
|api-079|FR-003|DELETE /projects/:p/members/:u malformed|400|400|3|PASS|
|api-080|FR-004|GET /projects/:p/boards guest|401|401|1|PASS|
|api-081|FR-004|GET /projects/:p/boards invalid|401|401|1|PASS|
|api-082|FR-001|GET /projects/:p/boards expired session|401|401|3|PASS|
|api-083|FR-004|POST /projects/:p/boards guest|401|401|2|PASS|
|api-084|FR-004|POST /projects/:p/boards invalid|401|401|2|PASS|
|api-085|FR-001|POST /projects/:p/boards expired session|401|401|3|PASS|
|api-086|FR-004|POST /projects/:p/boards malformed|400|400|3|PASS|
|api-087|FR-004|GET /boards/:b guest|401|401|2|PASS|
|api-088|FR-004|GET /boards/:b invalid|401|401|1|PASS|
|api-089|FR-001|GET /boards/:b expired session|401|401|3|PASS|
|api-090|FR-004|PATCH /boards/:b guest|401|401|2|PASS|
|api-091|FR-004|PATCH /boards/:b invalid|401|401|2|PASS|
|api-092|FR-001|PATCH /boards/:b expired session|401|401|3|PASS|
|api-093|FR-004|PATCH /boards/:b malformed|400|400|2|PASS|
|api-094|FR-004|POST /boards/:b/columns guest|401|401|3|PASS|
|api-095|FR-004|POST /boards/:b/columns invalid|401|401|2|PASS|
|api-096|FR-001|POST /boards/:b/columns expired session|401|401|3|PASS|
|api-097|FR-004|POST /boards/:b/columns malformed|400|400|2|PASS|
|api-098|FR-006|PATCH /boards/:b/columns/reorder guest|401|401|2|PASS|
|api-099|FR-006|PATCH /boards/:b/columns/reorder invalid|401|401|2|PASS|
|api-100|FR-001|PATCH /boards/:b/columns/reorder expired session|401|401|3|PASS|
|api-101|FR-006|PATCH /boards/:b/columns/reorder malformed|400|400|2|PASS|
|api-102|FR-004|PATCH /columns/:c guest|401|401|2|PASS|
|api-103|FR-004|PATCH /columns/:c invalid|401|401|2|PASS|
|api-104|FR-001|PATCH /columns/:c expired session|401|401|3|PASS|
|api-105|FR-004|PATCH /columns/:c malformed|400|400|2|PASS|
|api-106|FR-004|DELETE /columns/:c guest|401|401|2|PASS|
|api-107|FR-004|DELETE /columns/:c invalid|401|401|1|PASS|
|api-108|FR-001|DELETE /columns/:c expired session|401|401|3|PASS|
|api-109|FR-004|DELETE /columns/:c malformed|400|400|2|PASS|
|api-110|FR-005|POST /boards/:b/tasks guest|401|401|2|PASS|
|api-111|FR-005|POST /boards/:b/tasks invalid|401|401|3|PASS|
|api-112|FR-001|POST /boards/:b/tasks expired session|401|401|3|PASS|
|api-113|FR-005|POST /boards/:b/tasks malformed|400|400|2|PASS|
|api-114|FR-005|GET /boards/:b/tasks guest|401|401|2|PASS|
|api-115|FR-005|GET /boards/:b/tasks invalid|401|401|1|PASS|
|api-116|FR-001|GET /boards/:b/tasks expired session|401|401|3|PASS|
|api-117|FR-005|GET /tasks/me guest|401|401|2|PASS|
|api-118|FR-005|GET /tasks/me invalid|401|401|1|PASS|
|api-119|FR-001|GET /tasks/me expired session|401|401|3|PASS|
|api-120|FR-005|GET /tasks/:t guest|401|401|1|PASS|
|api-121|FR-005|GET /tasks/:t invalid|401|401|1|PASS|
|api-122|FR-001|GET /tasks/:t expired session|401|401|2|PASS|
|api-123|FR-005|PATCH /tasks/:t guest|401|401|2|PASS|
|api-124|FR-005|PATCH /tasks/:t invalid|401|401|1|PASS|
|api-125|FR-001|PATCH /tasks/:t expired session|401|401|4|PASS|
|api-126|FR-005|PATCH /tasks/:t malformed|400|400|4|PASS|
|api-127|FR-005|DELETE /tasks/:t guest|401|401|2|PASS|
|api-128|FR-005|DELETE /tasks/:t invalid|401|401|2|PASS|
|api-129|FR-001|DELETE /tasks/:t expired session|401|401|3|PASS|
|api-130|FR-005|DELETE /tasks/:t malformed|400|400|2|PASS|
|api-131|FR-006|PATCH /tasks/:t/move guest|401|401|2|PASS|
|api-132|FR-006|PATCH /tasks/:t/move invalid|401|401|2|PASS|
|api-133|FR-001|PATCH /tasks/:t/move expired session|401|401|3|PASS|
|api-134|FR-006|PATCH /tasks/:t/move malformed|400|400|2|PASS|
|api-135|FR-007|GET /tasks/:t/comments guest|401|401|1|PASS|
|api-136|FR-007|GET /tasks/:t/comments invalid|401|401|1|PASS|
|api-137|FR-001|GET /tasks/:t/comments expired session|401|401|2|PASS|
|api-138|FR-007|POST /tasks/:t/comments guest|401|401|2|PASS|
|api-139|FR-007|POST /tasks/:t/comments invalid|401|401|1|PASS|
|api-140|FR-001|POST /tasks/:t/comments expired session|401|401|4|PASS|
|api-141|FR-007|POST /tasks/:t/comments malformed|400|400|2|PASS|
|api-142|FR-007|PATCH /comments/:m guest|401|401|2|PASS|
|api-143|FR-007|PATCH /comments/:m invalid|401|401|1|PASS|
|api-144|FR-001|PATCH /comments/:m expired session|401|401|3|PASS|
|api-145|FR-007|PATCH /comments/:m malformed|400|400|1|PASS|
|api-146|FR-007|DELETE /comments/:m guest|401|401|2|PASS|
|api-147|FR-007|DELETE /comments/:m invalid|401|401|1|PASS|
|api-148|FR-001|DELETE /comments/:m expired session|401|401|3|PASS|
|api-149|FR-007|DELETE /comments/:m malformed|400|400|2|PASS|
|api-150|FR-008|GET /notifications guest|401|401|2|PASS|
|api-151|FR-008|GET /notifications invalid|401|401|2|PASS|
|api-152|FR-001|GET /notifications expired session|401|401|3|PASS|
|api-153|FR-008|PATCH /notifications/read-all guest|401|401|2|PASS|
|api-154|FR-008|PATCH /notifications/read-all invalid|401|401|2|PASS|
|api-155|FR-001|PATCH /notifications/read-all expired session|401|401|3|PASS|
|api-156|FR-008|PATCH /notifications/read-all malformed|400|400|2|PASS|
|api-157|FR-008|PATCH /notifications/:n/read guest|401|401|2|PASS|
|api-158|FR-008|PATCH /notifications/:n/read invalid|401|401|2|PASS|
|api-159|FR-001|PATCH /notifications/:n/read expired session|401|401|3|PASS|
|api-160|FR-008|PATCH /notifications/:n/read malformed|400|400|2|PASS|
|api-161|FR-002|POST /projects valid|201|201|19|PASS|
|api-162|FR-002|GET /projects/:p valid|200|200|18|PASS|
|api-163|FR-002|PATCH /projects/:p valid|200|200|11|PASS|
|api-164|FR-001|POST /auth/register empty|400|400|2|PASS|
|api-165|FR-001|POST /auth/register wrong type|400|400|2|PASS|
|api-166|FR-001|POST /auth/login empty|400|400|2|PASS|
|api-167|FR-001|POST /auth/login wrong type|400|400|3|PASS|
|api-168|FR-001|PATCH /auth/me empty|400|400|5|PASS|
|api-169|FR-001|PATCH /auth/me wrong type|400|400|4|PASS|
|api-170|FR-002|POST /projects empty|400|400|4|PASS|
|api-171|FR-002|POST /projects wrong type|400|400|5|PASS|
|api-172|FR-002|GET /projects/:p bad ID|400|400|3|PASS|
|api-173|FR-002|GET /projects/:p absent ID|404|404|5|PASS|
|api-174|FR-002|PATCH /projects/:p bad ID|400|400|4|PASS|
|api-175|FR-002|PATCH /projects/:p absent ID|404|404|5|PASS|
|api-176|FR-002|PATCH /projects/:p unrelated|404|404|4|PASS|
|api-177|FR-002|PATCH /projects/:p wrong type|400|400|6|PASS|
|api-178|FR-002|DELETE /projects/:p bad ID|400|400|4|PASS|
|api-179|FR-002|DELETE /projects/:p absent ID|404|404|5|PASS|
|api-180|FR-002|DELETE /projects/:p unrelated|404|404|5|PASS|
|api-181|FR-010|GET /projects/:p/dashboard bad ID|400|400|3|PASS|
|api-182|FR-010|GET /projects/:p/dashboard absent ID|404|404|6|PASS|
|api-183|FR-011|GET /projects/:p/activity bad ID|400|400|4|PASS|
|api-184|FR-011|GET /projects/:p/activity absent ID|404|404|5|PASS|
|api-185|FR-005|GET /projects/:p/tasks bad ID|400|400|4|PASS|
|api-186|FR-005|GET /projects/:p/tasks absent ID|404|404|6|PASS|
|api-187|FR-003|GET /projects/:p/members bad ID|400|400|5|PASS|
|api-188|FR-003|GET /projects/:p/members absent ID|404|404|4|PASS|
|api-189|FR-003|POST /projects/:p/invitations bad ID|400|400|4|PASS|
|api-190|FR-003|POST /projects/:p/invitations absent ID|404|404|9|PASS|
|api-191|FR-003|POST /projects/:p/invitations unrelated|404|404|7|PASS|
|api-192|FR-003|POST /projects/:p/invitations empty|400|400|13|PASS|
|api-193|FR-003|POST /projects/:p/invitations wrong type|400|400|7|PASS|
|api-194|FR-003|POST /invitations/:i/accept bad ID|400|400|4|PASS|
|api-195|FR-003|POST /invitations/:i/accept absent ID|404|404|5|PASS|
|api-196|FR-003|POST /invitations/:i/revoke bad ID|400|400|4|PASS|
|api-197|FR-003|POST /invitations/:i/revoke absent ID|404|404|5|PASS|
|api-198|FR-003|PATCH /projects/:p/members/:u bad ID|400|400|4|PASS|
|api-199|FR-003|PATCH /projects/:p/members/:u absent ID|404|404|4|PASS|
|api-200|FR-003|PATCH /projects/:p/members/:u unrelated|404|404|5|PASS|
|api-201|FR-003|DELETE /projects/:p/members/:u bad ID|400|400|4|PASS|
|api-202|FR-003|DELETE /projects/:p/members/:u absent ID|404|404|5|PASS|
|api-203|FR-003|DELETE /projects/:p/members/:u unrelated|404|404|5|PASS|
|api-204|FR-004|GET /projects/:p/boards bad ID|400|400|4|PASS|
|api-205|FR-004|GET /projects/:p/boards absent ID|404|404|5|PASS|
|api-206|FR-004|POST /projects/:p/boards bad ID|400|400|4|PASS|
|api-207|FR-004|POST /projects/:p/boards absent ID|404|404|5|PASS|
|api-208|FR-004|POST /projects/:p/boards unrelated|404|404|4|PASS|
|api-209|FR-004|POST /projects/:p/boards empty|400|400|6|PASS|
|api-210|FR-004|POST /projects/:p/boards wrong type|400|400|7|PASS|
|api-211|FR-004|GET /boards/:b bad ID|400|400|4|PASS|
|api-212|FR-004|GET /boards/:b absent ID|404|404|4|PASS|
|api-213|FR-004|PATCH /boards/:b bad ID|400|400|4|PASS|
|api-214|FR-004|PATCH /boards/:b absent ID|404|404|5|PASS|
|api-215|FR-004|PATCH /boards/:b empty|400|400|9|PASS|
|api-216|FR-004|PATCH /boards/:b wrong type|400|400|9|PASS|
|api-217|FR-004|POST /boards/:b/columns bad ID|400|400|4|PASS|
|api-218|FR-004|POST /boards/:b/columns absent ID|404|404|5|PASS|
|api-219|FR-004|POST /boards/:b/columns empty|400|400|10|PASS|
|api-220|FR-004|POST /boards/:b/columns wrong type|400|400|8|PASS|
|api-221|FR-006|PATCH /boards/:b/columns/reorder bad ID|400|400|4|PASS|
|api-222|FR-006|PATCH /boards/:b/columns/reorder absent ID|404|404|4|PASS|
|api-223|FR-004|PATCH /columns/:c bad ID|400|400|3|PASS|
|api-224|FR-004|PATCH /columns/:c absent ID|404|404|4|PASS|
|api-225|FR-004|DELETE /columns/:c bad ID|400|400|5|PASS|
|api-226|FR-004|DELETE /columns/:c absent ID|404|404|5|PASS|
|api-227|FR-005|POST /boards/:b/tasks bad ID|400|400|3|PASS|
|api-228|FR-005|POST /boards/:b/tasks absent ID|404|404|5|PASS|
|api-229|FR-005|GET /boards/:b/tasks bad ID|400|400|4|PASS|
|api-230|FR-005|GET /boards/:b/tasks absent ID|404|404|4|PASS|
|api-231|FR-005|GET /tasks/:t bad ID|400|400|3|PASS|
|api-232|FR-005|GET /tasks/:t absent ID|404|404|4|PASS|
|api-233|FR-005|PATCH /tasks/:t bad ID|400|400|4|PASS|
|api-234|FR-005|PATCH /tasks/:t absent ID|404|404|4|PASS|
|api-235|FR-005|DELETE /tasks/:t bad ID|400|400|4|PASS|
|api-236|FR-005|DELETE /tasks/:t absent ID|404|404|5|PASS|
|api-237|FR-006|PATCH /tasks/:t/move bad ID|400|400|5|PASS|
|api-238|FR-006|PATCH /tasks/:t/move absent ID|404|404|5|PASS|
|api-239|FR-007|GET /tasks/:t/comments bad ID|400|400|3|PASS|
|api-240|FR-007|GET /tasks/:t/comments absent ID|404|404|4|PASS|
|api-241|FR-007|POST /tasks/:t/comments bad ID|400|400|5|PASS|
|api-242|FR-007|POST /tasks/:t/comments absent ID|404|404|5|PASS|
|api-243|FR-007|PATCH /comments/:m bad ID|400|400|4|PASS|
|api-244|FR-007|PATCH /comments/:m absent ID|404|404|5|PASS|
|api-245|FR-007|DELETE /comments/:m bad ID|400|400|4|PASS|
|api-246|FR-007|DELETE /comments/:m absent ID|404|404|4|PASS|
|api-247|FR-008|PATCH /notifications/:n/read bad ID|400|400|5|PASS|
|api-248|FR-008|PATCH /notifications/:n/read absent ID|404|404|8|PASS|
|api-249|FR-002|POST /projects long name|400|400|6|PASS|
|api-250|FR-002|POST /projects oversized|413|413|5|PASS|
|api-251|FR-002|POST /projects date range|400|400|6|PASS|
|api-252|FR-011|GET /projects/:p/activity page=0|400|400|7|PASS|
|api-253|FR-011|GET /projects/:p/activity page=-1|400|400|8|PASS|
|api-254|FR-011|GET /projects/:p/activity limit=101|400|400|6|PASS|
|api-255|FR-008|GET /notifications page=0|400|400|4|PASS|
|api-256|FR-008|GET /notifications page=-1|400|400|4|PASS|
|api-257|FR-008|GET /notifications limit=101|400|400|4|PASS|
|api-258|FR-003|POST /projects/:p/invitations valid|201|201|15|PASS|
|api-259|FR-003|POST /projects/:p/invitations duplicate|409|409|14|PASS|
|api-260|FR-003|GET /invitations/me valid|200|200|8|PASS|
|api-261|FR-003|POST /invitations/:i/accept empty|400|400|7|PASS|
|api-262|FR-003|POST /invitations/:i/accept wrong type|400|400|7|PASS|
|api-263|FR-003|POST /invitations/:i/accept valid|201|201|10|PASS|
|api-264|FR-003|POST /invitations/:i/accept replay|409|409|8|PASS|
|api-265|FR-003|PATCH /projects/:p/members/:u empty|400|400|10|PASS|
|api-266|FR-003|PATCH /projects/:p/members/:u wrong type|400|400|8|PASS|
|api-267|FR-003|PATCH /projects/:p/members/:u valid|200|200|12|PASS|
|api-268|FR-002|DELETE /projects/:p manager|403|403|6|PASS|
|api-269|FR-003|POST /projects/:p/invitations second invite|201|201|12|PASS|
|api-270|FR-003|POST /invitations/:i/revoke valid|201|201|12|PASS|
|api-271|FR-004|POST /projects/:p/boards valid|201|201|11|PASS|
|api-272|FR-004|PATCH /boards/:b valid|200|200|13|PASS|
|api-273|FR-004|POST /boards/:b/columns valid|201|201|12|PASS|
|api-274|FR-004|GET /boards/:b valid|200|200|8|PASS|
|api-275|FR-006|PATCH /boards/:b/columns/reorder empty|400|400|10|PASS|
|api-276|FR-006|PATCH /boards/:b/columns/reorder wrong type|400|400|8|PASS|
|api-277|FR-006|PATCH /boards/:b/columns/reorder valid|200|200|15|PASS|
|api-278|FR-004|PATCH /columns/:c wrong type|400|400|10|PASS|
|api-279|FR-004|PATCH /columns/:c valid|200|200|13|PASS|
|api-280|FR-004|DELETE /columns/:c valid|200|200|16|PASS|
|api-281|FR-005|POST /boards/:b/tasks empty|400|400|12|PASS|
|api-282|FR-005|POST /boards/:b/tasks wrong type|400|400|8|PASS|
|api-283|FR-009|recipient socket joins|Stored or event invariant|Assertions matched|14|PASS|
|api-284|FR-005|POST /boards/:b/tasks valid|201|201|19|PASS|
|api-285|FR-005|GET /tasks/:t valid|200|200|8|PASS|
|api-286|FR-005|recipient events after assignment|Stored or event invariant|See measurements|0|PASS|
|api-287|FR-005|PATCH /tasks/:t wrong type|400|400|10|PASS|
|api-288|FR-006|PATCH /tasks/:t/move wrong type|400|400|20|PASS|
|api-289|FR-006|PATCH /tasks/:t/move empty|400|400|16|PASS|
|api-290|FR-007|POST /tasks/:t/comments wrong type|400|400|16|PASS|
|api-291|FR-007|POST /tasks/:t/comments empty|400|400|15|PASS|
|api-292|FR-005|PATCH /tasks/:t valid|200|200|25|PASS|
|api-293|FR-006|PATCH /tasks/:t/move negative|400|400|28|PASS|
|api-294|FR-006|PATCH /tasks/:t/move valid|200|200|19|PASS|
|api-295|FR-007|POST /tasks/:t/comments valid|201|201|13|PASS|
|api-296|FR-007|PATCH /comments/:m empty|400|400|26|PASS|
|api-297|FR-007|PATCH /comments/:m wrong type|400|400|16|PASS|
|api-298|FR-007|PATCH /comments/:m valid|200|200|17|PASS|
|api-299|FR-010|GET /dashboard valid|200|200|15|PASS|
|api-300|FR-002|GET /projects valid|200|200|14|PASS|
|api-301|FR-010|GET /projects/:p/dashboard valid|200|200|11|PASS|
|api-302|FR-011|GET /projects/:p/activity valid|200|200|20|PASS|
|api-303|FR-005|GET /projects/:p/tasks valid|200|200|9|PASS|
|api-304|FR-003|GET /projects/:p/members valid|200|200|24|PASS|
|api-305|FR-004|GET /projects/:p/boards valid|200|200|8|PASS|
|api-306|FR-005|GET /boards/:b/tasks valid|200|200|29|PASS|
|api-307|FR-005|GET /tasks/me valid|200|200|38|PASS|
|api-308|FR-007|GET /tasks/:t/comments valid|200|200|18|PASS|
|api-309|FR-008|GET /notifications valid|200|200|13|PASS|
|api-310|FR-008|PATCH /notifications/:n/read wrong type|400|400|12|PASS|
|api-311|FR-008|PATCH /notifications/:n/read valid|200|200|20|PASS|
|api-312|FR-008|PATCH /notifications/read-all valid|200|200|15|PASS|
|api-313|FR-003|membership IDs match stored membership|Stored or event invariant|Assertions matched|21|PASS|
|api-314|FR-011|parallel writes and one history change|Stored or event invariant|Assertions matched|23|PASS|
|api-315|FR-001|restart retains session, records and revision|Stored or event invariant|Assertions matched|20|PASS|
|api-316|FR-002|PATCH /projects/:p empty patch|400|400|8|PASS|
|api-317|FR-006|no revision change for empty PATCH /projects/:p|Stored or event invariant|Assertions matched|1|PASS|
|api-318|FR-004|PATCH /columns/:c empty patch|400|400|24|PASS|
|api-319|FR-006|no revision change for empty PATCH /columns/:c|Stored or event invariant|Assertions matched|1|PASS|
|api-320|FR-005|PATCH /tasks/:t empty patch|400|400|12|PASS|
|api-321|FR-006|no revision change for empty PATCH /tasks/:t|Stored or event invariant|Assertions matched|1|PASS|
|api-322|FR-007|DELETE /comments/:m valid|200|200|18|PASS|
|api-323|FR-005|DELETE /tasks/:t valid|200|200|15|PASS|
|api-324|FR-003|DELETE /projects/:p/members/:u valid|200|200|18|PASS|
|api-325|FR-002|DELETE /projects/:p valid|200|200|17|PASS|
|api-326|FR-002|cascade has no residual project records|Stored or event invariant|Assertions matched|10|PASS|
|api-327|FR-001|POST /auth/logout valid|200|200|12|PASS|
|api-328|FR-001|GET /auth/me logged out|401|401|3|PASS|
|api-329|FR-001|shared authentication request budget|429|429|524|PASS|
|journey-001|FR-001|register Owner|UI and persisted workflow agree|Assertions matched|890|PASS|
|journey-002|FR-001|register Manager|UI and persisted workflow agree|Assertions matched|739|PASS|
|journey-003|FR-001|register Member|UI and persisted workflow agree|Assertions matched|693|PASS|
|journey-004|FR-001|register Outsider|UI and persisted workflow agree|Assertions matched|749|PASS|
|journey-005|FR-002|create private group with keyboard and default columns|UI and persisted workflow agree|Assertions matched|1071|PASS|
|journey-006|FR-003|outsider project denial|UI and persisted workflow agree|Assertions matched|877|PASS|
|journey-007|FR-003|invite and accept Manager|UI and persisted workflow agree|Assertions matched|905|PASS|
|journey-008|FR-003|invite and accept Member|UI and persisted workflow agree|Assertions matched|873|PASS|
|journey-009|FR-004|manager creates board, renames and configures column|UI and persisted workflow agree|Assertions matched|1318|PASS|
|journey-010|FR-009|owner creates two cards and live delivery|UI and persisted workflow agree|Assertions matched|753|PASS|
|journey-011|FR-005|manager assigns then reassigns and changes priority|UI and persisted workflow agree|Assertions matched|746|PASS|
|journey-012|FR-008|live assignment notification and read persistence|UI and persisted workflow agree|Assertions matched|711|PASS|
|journey-013|FR-007|member discussion, owner reply, edit and removal|UI and persisted workflow agree|Assertions matched|1359|PASS|
|journey-014|FR-006|member reorder and status reflected in owner session|UI and persisted workflow agree|Assertions matched|1558|PASS|
|journey-015|FR-012|project filters across boards|UI and persisted workflow agree|Assertions matched|103|PASS|
|journey-016|FR-010|analytics against persisted tasks|UI and persisted workflow agree|Assertions matched|1047|PASS|
|journey-017|FR-001|logout, back button and login restore work|UI and persisted workflow agree|Assertions matched|1343|PASS|
|journey-018|FR-005|delete task, child cleanup and live removal|UI and persisted workflow agree|Assertions matched|1260|PASS|
|journey-019|FR-004|remove empty custom column|UI and persisted workflow agree|Assertions matched|1035|PASS|
|journey-020|FR-003|owner role change and removal|UI and persisted workflow agree|Assertions matched|1357|PASS|
|journey-021|FR-003|manager leaves via settings|UI and persisted workflow agree|Assertions matched|941|PASS|
|journey-022|FR-002|project archive and delete|UI and persisted workflow agree|Assertions matched|1078|PASS|
|journey-023|FR-002|no runtime exceptions or broken assets|UI and persisted workflow agree|Assertions matched|0|PASS|
|views-001|FR-002|guest / 1440|Render, redirect or axe assertion|Assertions matched|823|PASS|
|views-002|FR-002|axe /|Render, redirect or axe assertion|Assertions matched|233|PASS|
|views-003|FR-001|guest /login 1440|Render, redirect or axe assertion|Assertions matched|285|PASS|
|views-004|FR-001|axe /login|Render, redirect or axe assertion|Assertions matched|65|PASS|
|views-005|FR-001|guest /register 1440|Render, redirect or axe assertion|Assertions matched|171|PASS|
|views-006|FR-001|axe /register|Render, redirect or axe assertion|Assertions matched|88|PASS|
|views-007|FR-003|guest /invite/bad#invalid 1440|Render, redirect or axe assertion|Assertions matched|181|PASS|
|views-008|FR-010|guest redirect /dashboard|Render, redirect or axe assertion|Assertions matched|61|PASS|
|views-009|FR-002|guest redirect /projects|Render, redirect or axe assertion|Assertions matched|51|PASS|
|views-010|FR-005|guest redirect /tasks|Render, redirect or axe assertion|Assertions matched|45|PASS|
|views-011|FR-008|guest redirect /notifications|Render, redirect or axe assertion|Assertions matched|45|PASS|
|views-012|FR-003|guest redirect /invitations|Render, redirect or axe assertion|Assertions matched|50|PASS|
|views-013|FR-001|guest redirect /settings|Render, redirect or axe assertion|Assertions matched|45|PASS|
|views-014|FR-002|guest redirect /projects/:id|Render, redirect or axe assertion|Assertions matched|47|PASS|
|views-015|FR-004|guest redirect /projects/:id/board|Render, redirect or axe assertion|Assertions matched|43|PASS|
|views-016|FR-002|guest redirect /projects/:id/overview|Render, redirect or axe assertion|Assertions matched|50|PASS|
|views-017|FR-003|guest redirect /projects/:id/members|Render, redirect or axe assertion|Assertions matched|47|PASS|
|views-018|FR-011|guest redirect /projects/:id/activity|Render, redirect or axe assertion|Assertions matched|48|PASS|
|views-019|FR-010|guest redirect /projects/:id/analytics|Render, redirect or axe assertion|Assertions matched|49|PASS|
|views-020|FR-001|guest redirect /projects/:id/settings|Render, redirect or axe assertion|Assertions matched|46|PASS|
|views-021|FR-010|invalid redirect /dashboard|Render, redirect or axe assertion|Assertions matched|73|PASS|
|views-022|FR-002|invalid redirect /projects|Render, redirect or axe assertion|Assertions matched|77|PASS|
|views-023|FR-005|invalid redirect /tasks|Render, redirect or axe assertion|Assertions matched|55|PASS|
|views-024|FR-008|invalid redirect /notifications|Render, redirect or axe assertion|Assertions matched|74|PASS|
|views-025|FR-003|invalid redirect /invitations|Render, redirect or axe assertion|Assertions matched|65|PASS|
|views-026|FR-001|invalid redirect /settings|Render, redirect or axe assertion|Assertions matched|55|PASS|
|views-027|FR-002|invalid redirect /projects/:id|Render, redirect or axe assertion|Assertions matched|64|PASS|
|views-028|FR-004|invalid redirect /projects/:id/board|Render, redirect or axe assertion|Assertions matched|53|PASS|
|views-029|FR-002|invalid redirect /projects/:id/overview|Render, redirect or axe assertion|Assertions matched|53|PASS|
|views-030|FR-003|invalid redirect /projects/:id/members|Render, redirect or axe assertion|Assertions matched|57|PASS|
|views-031|FR-011|invalid redirect /projects/:id/activity|Render, redirect or axe assertion|Assertions matched|51|PASS|
|views-032|FR-010|invalid redirect /projects/:id/analytics|Render, redirect or axe assertion|Assertions matched|55|PASS|
|views-033|FR-001|invalid redirect /projects/:id/settings|Render, redirect or axe assertion|Assertions matched|80|PASS|
|views-034|FR-010|expired redirect /dashboard|Render, redirect or axe assertion|Assertions matched|57|PASS|
|views-035|FR-002|expired redirect /projects|Render, redirect or axe assertion|Assertions matched|51|PASS|
|views-036|FR-005|expired redirect /tasks|Render, redirect or axe assertion|Assertions matched|82|PASS|
|views-037|FR-008|expired redirect /notifications|Render, redirect or axe assertion|Assertions matched|87|PASS|
|views-038|FR-003|expired redirect /invitations|Render, redirect or axe assertion|Assertions matched|106|PASS|
|views-039|FR-001|expired redirect /settings|Render, redirect or axe assertion|Assertions matched|89|PASS|
|views-040|FR-002|expired redirect /projects/:id|Render, redirect or axe assertion|Assertions matched|55|PASS|
|views-041|FR-004|expired redirect /projects/:id/board|Render, redirect or axe assertion|Assertions matched|81|PASS|
|views-042|FR-002|expired redirect /projects/:id/overview|Render, redirect or axe assertion|Assertions matched|84|PASS|
|views-043|FR-003|expired redirect /projects/:id/members|Render, redirect or axe assertion|Assertions matched|96|PASS|
|views-044|FR-011|expired redirect /projects/:id/activity|Render, redirect or axe assertion|Assertions matched|122|PASS|
|views-045|FR-010|expired redirect /projects/:id/analytics|Render, redirect or axe assertion|Assertions matched|72|PASS|
|views-046|FR-001|expired redirect /projects/:id/settings|Render, redirect or axe assertion|Assertions matched|62|PASS|
|views-047|FR-010|signed /dashboard 1440|Render, redirect or axe assertion|Assertions matched|245|PASS|
|views-048|FR-010|axe /dashboard|Render, redirect or axe assertion|Assertions matched|110|PASS|
|views-049|FR-002|signed /projects 1440|Render, redirect or axe assertion|Assertions matched|209|PASS|
|views-050|FR-002|axe /projects|Render, redirect or axe assertion|Assertions matched|86|PASS|
|views-051|FR-005|signed /tasks 1440|Render, redirect or axe assertion|Assertions matched|221|PASS|
|views-052|FR-005|axe /tasks|Render, redirect or axe assertion|Assertions matched|124|PASS|
|views-053|FR-008|signed /notifications 1440|Render, redirect or axe assertion|Assertions matched|283|PASS|
|views-054|FR-008|axe /notifications|Render, redirect or axe assertion|Assertions matched|119|PASS|
|views-055|FR-003|signed /invitations 1440|Render, redirect or axe assertion|Assertions matched|282|PASS|
|views-056|FR-003|axe /invitations|Render, redirect or axe assertion|Assertions matched|82|PASS|
|views-057|FR-001|signed /settings 1440|Render, redirect or axe assertion|Assertions matched|221|PASS|
|views-058|FR-001|axe /settings|Render, redirect or axe assertion|Assertions matched|83|PASS|
|views-059|FR-002|signed /projects/:id 1440|Render, redirect or axe assertion|Assertions matched|1011|PASS|
|views-060|FR-002|axe /projects/:id|Render, redirect or axe assertion|Assertions matched|145|PASS|
|views-061|FR-004|signed /projects/:id/board 1440|Render, redirect or axe assertion|Assertions matched|1100|PASS|
|views-062|FR-004|axe /projects/:id/board|Render, redirect or axe assertion|Assertions matched|133|PASS|
|views-063|FR-002|signed /projects/:id/overview 1440|Render, redirect or axe assertion|Assertions matched|1008|PASS|
|views-064|FR-002|axe /projects/:id/overview|Render, redirect or axe assertion|Assertions matched|112|PASS|
|views-065|FR-003|signed /projects/:id/members 1440|Render, redirect or axe assertion|Assertions matched|1004|PASS|
|views-066|FR-003|axe /projects/:id/members|Render, redirect or axe assertion|Assertions matched|95|PASS|
|views-067|FR-011|signed /projects/:id/activity 1440|Render, redirect or axe assertion|Assertions matched|1007|PASS|
|views-068|FR-011|axe /projects/:id/activity|Render, redirect or axe assertion|Assertions matched|106|PASS|
|views-069|FR-010|signed /projects/:id/analytics 1440|Render, redirect or axe assertion|Assertions matched|1018|PASS|
|views-070|FR-010|axe /projects/:id/analytics|Render, redirect or axe assertion|Assertions matched|118|PASS|
|views-071|FR-001|signed /projects/:id/settings 1440|Render, redirect or axe assertion|Assertions matched|1006|PASS|
|views-072|FR-001|axe /projects/:id/settings|Render, redirect or axe assertion|Assertions matched|82|PASS|
|views-073|FR-002|signed /projects/:id/other 1440|Render, redirect or axe assertion|Assertions matched|1002|PASS|
|views-074|FR-002|signed /other 1440|Render, redirect or axe assertion|Assertions matched|232|PASS|
|views-075|FR-002|signed /projects/bad 1440|Render, redirect or axe assertion|Assertions matched|1017|PASS|
|views-076|FR-002|signed /projects/:key 1440|Render, redirect or axe assertion|Assertions matched|1000|PASS|
|views-077|FR-005|signed /projects/:id/board?task=:key 1440|Render, redirect or axe assertion|Assertions matched|1031|PASS|
|views-078|FR-004|signed /projects/:id/board?board=:key 1440|Render, redirect or axe assertion|Assertions matched|1022|PASS|
|views-079|FR-002|signed / 1440|Render, redirect or axe assertion|Assertions matched|229|PASS|
|views-080|FR-001|signed /login 1440|Render, redirect or axe assertion|Assertions matched|228|PASS|
|views-081|FR-001|signed /register 1440|Render, redirect or axe assertion|Assertions matched|240|PASS|
|views-082|FR-002|unexpected console errors 1440|Render, redirect or axe assertion|Assertions matched|0|PASS|
|views-083|FR-002|guest / 390|Render, redirect or axe assertion|Assertions matched|262|PASS|
|views-084|FR-001|guest /login 390|Render, redirect or axe assertion|Assertions matched|97|PASS|
|views-085|FR-001|guest /register 390|Render, redirect or axe assertion|Assertions matched|65|PASS|
|views-086|FR-003|guest /invite/bad#invalid 390|Render, redirect or axe assertion|Assertions matched|67|PASS|
|views-087|FR-010|signed /dashboard 390|Render, redirect or axe assertion|Assertions matched|108|PASS|
|views-088|FR-002|signed /projects 390|Render, redirect or axe assertion|Assertions matched|88|PASS|
|views-089|FR-005|signed /tasks 390|Render, redirect or axe assertion|Assertions matched|106|PASS|
|views-090|FR-008|signed /notifications 390|Render, redirect or axe assertion|Assertions matched|185|PASS|
|views-091|FR-003|signed /invitations 390|Render, redirect or axe assertion|Assertions matched|172|PASS|
|views-092|FR-001|signed /settings 390|Render, redirect or axe assertion|Assertions matched|124|PASS|
|views-093|FR-002|signed /projects/:id 390|Render, redirect or axe assertion|Assertions matched|903|PASS|
|views-094|FR-004|signed /projects/:id/board 390|Render, redirect or axe assertion|Assertions matched|941|PASS|
|views-095|FR-002|signed /projects/:id/overview 390|Render, redirect or axe assertion|Assertions matched|881|PASS|
|views-096|FR-003|signed /projects/:id/members 390|Render, redirect or axe assertion|Assertions matched|883|PASS|
|views-097|FR-011|signed /projects/:id/activity 390|Render, redirect or axe assertion|Assertions matched|886|PASS|
|views-098|FR-010|signed /projects/:id/analytics 390|Render, redirect or axe assertion|Assertions matched|913|PASS|
|views-099|FR-001|signed /projects/:id/settings 390|Render, redirect or axe assertion|Assertions matched|919|PASS|
|views-100|FR-002|signed /projects/:id/other 390|Render, redirect or axe assertion|Assertions matched|881|PASS|
|views-101|FR-002|signed /other 390|Render, redirect or axe assertion|Assertions matched|88|PASS|
|views-102|FR-002|signed /projects/bad 390|Render, redirect or axe assertion|Assertions matched|871|PASS|
|views-103|FR-002|signed /projects/:key 390|Render, redirect or axe assertion|Assertions matched|889|PASS|
|views-104|FR-005|signed /projects/:id/board?task=:key 390|Render, redirect or axe assertion|Assertions matched|882|PASS|
|views-105|FR-004|signed /projects/:id/board?board=:key 390|Render, redirect or axe assertion|Assertions matched|886|PASS|
|views-106|FR-002|signed / 390|Render, redirect or axe assertion|Assertions matched|96|PASS|
|views-107|FR-001|signed /login 390|Render, redirect or axe assertion|Assertions matched|111|PASS|
|views-108|FR-001|signed /register 390|Render, redirect or axe assertion|Assertions matched|92|PASS|
|views-109|FR-002|mobile sidebar navigation|Render, redirect or axe assertion|Assertions matched|115|PASS|
|views-110|FR-002|unexpected console errors 390|Render, redirect or axe assertion|Assertions matched|0|PASS|
|faults-001|FR-010|dashboard 500 retry|Recovery condition holds|Assertions matched|307|PASS|
|faults-002|FR-010|empty dashboard and cancelled project modal|Recovery condition holds|Assertions matched|174|PASS|
|faults-003|FR-003|aborted request recovery|Recovery condition holds|Assertions matched|245|PASS|
|faults-004|FR-003|empty invitation list explains state|Recovery condition holds|Assertions matched|151|PASS|
|faults-005|FR-007|empty comment thread renders|Recovery condition holds|Assertions matched|1048|PASS|
|faults-006|FR-001|profile success cleared on failed edit|Recovery condition holds|Assertions matched|348|PASS|
|faults-007|FR-005|board URL for missing task has useful feedback|Recovery condition holds|Assertions matched|920|PASS|
|faults-008|FR-004|board URL for missing board has useful feedback|Recovery condition holds|Assertions matched|875|PASS|
|faults-009|FR-002|in-progress project draft survives teammate change|Recovery condition holds|Assertions matched|2191|PASS|
|faults-010|FR-009|network interruption and reconnection|Recovery condition holds|Assertions matched|1136|PASS|
|faults-011|FR-005|rapid submit and literal text rendered safely|Recovery condition holds|Assertions matched|2022|PASS|
|faults-012|FR-012|navigation search and personal filter|Recovery condition holds|Assertions matched|1124|PASS|
|faults-013|FR-008|last full notification page stops at exactly fifty|Recovery condition holds|Assertions matched|163|PASS|
|faults-014|FR-008|notification pagination forwards and backwards|Recovery condition holds|Assertions matched|383|PASS|
|faults-015|FR-003|invalid saved invitation does not crash page|Recovery condition holds|Assertions matched|174|PASS|
|faults-016|FR-002|no unexpected exceptions during recovery|Recovery condition holds|Assertions matched|0|PASS|
|faults-017|FR-001|nested page refresh recovers after logout in second tab|Recovery condition holds|Assertions matched|1392|PASS|
|faults-018|UX-01|public trace and keyboard navigation|Recovery condition holds|Assertions matched|264|PASS|
|compat-001|FR-001|Chrome login, navigation, task creation, reload, live movement|Live update and reload|159.0.8154.58|6854|PASS|
|compat-002|FR-001|Firefox login, navigation, task creation, reload, live movement|Live update and reload|159.0|12869|PASS|
|compat-003|FR-001|WebKit login, navigation, task creation, reload, live movement|Live update and reload|Engine exited before navigation|643|BLOCKED|
|controls-001|FR-001|asset and session configuration|State matches named condition|Assertions matched|22|PASS|
|controls-002|FR-001|client validation and invalid credentials|State matches named condition|Assertions matched|1287|PASS|
|controls-003|FR-003|create then revoke pending invitation|State matches named condition|Assertions matched|1874|PASS|
|controls-004|FR-003|signed out private link survives sign-in and refresh|State matches named condition|Assertions matched|4623|PASS|
|controls-005|FR-011|activity pagination and stable boundaries|State matches named condition|Assertions matched|1262|PASS|
|controls-006|FR-002|cancel project deletion|State matches named condition|Assertions matched|1966|PASS|
|controls-007|FR-006|failed optimistic move rolls back|State matches named condition|Assertions matched|1389|PASS|
|controls-008|FR-005|slow API then empty task list recovers|State matches named condition|Assertions matched|551|PASS|
|controls-009|FR-002|independent references and dense positions|State matches named condition|See measurements|26|PASS|
|controls-010|FR-002|no uncaught page exceptions|State matches named condition|Assertions matched|0|PASS|
|load-001|FR-010|bounded reads 1|Zero read or count errors|See measurements|194|PASS|
|load-002|FR-010|bounded reads 5|Zero read or count errors|See measurements|450|PASS|
|load-003|FR-010|bounded reads 10|Zero read or count errors|See measurements|817|PASS|
|load-004|FR-010|bounded reads 25|Zero read or count errors|See measurements|1944|PASS|
|load-005|FR-010|bounded reads 50|Zero read or count errors|See measurements|3951|PASS|
|load-006|FR-012|browser navigation and large list search|Zero read or count errors|See measurements|1349|PASS|

The separate Vitest run lists case names, file paths and durations in qa-artifacts/logs/release-test.log. The smoke scenario runs server/smoke.js as a single command and records its outcome in release-smoke.log.
