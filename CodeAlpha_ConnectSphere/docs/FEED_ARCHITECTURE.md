# Feed architecture

Home reads outgoing IDs, adds the viewer, then selects matching authors. Explore excludes the viewer unless a search term is supplied. A profile fixes authorId. All three use descending creation time with descending ObjectId for ties. The next page selects earlier times or equal times with smaller IDs. Fetch limit plus one and encode the last returned tuple only when another page exists.

Authors, reaction totals, comment totals and personal likes use batch queries for the selected page. This avoids one request per author. Concurrent edits never move a post. New arrivals appear on refresh. Cursor traversal is not a snapshot of changing follow membership.

At scale inspect query plans, cap query costs, move substring search to a search index, cache adjacency sets, and precompute per-user inboxes for ordinary publishers. Merge high-fan-out publishers at read time. Recheck visibility and deletions on hydration.
